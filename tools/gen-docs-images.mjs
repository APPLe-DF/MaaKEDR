import {createHash} from "node:crypto";
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_IMAGES = join(ROOT, "docs", ".vuepress", "public", "images");
const SOURCE_IMAGES = join(ROOT, "docs", ".vuepress", "image-sources");

const LOGO_SOURCE = join(PUBLIC_IMAGES, "maakedr-logo_512x512.png");
const PAPER_SOURCE = join(SOURCE_IMAGES, "kedr-paper-canvas.jpg");
const SNOW_SOURCE = join(SOURCE_IMAGES, "kedr-hero-snowfield.jpg");

/**
 * 离线烘焙深色纸纹：精确复刻原先 CSS `filter: grayscale(1) invert(1) brightness(0.6) contrast(0.92)` 的结果。
 * CSS 简写 filter 在 sRGB 空间按 grayscale 的 Rec.709 亮度矩阵计算，再用固定公式做 invert / brightness / contrast，
 * 预先烘成图片后浏览器就不必对全屏 fixed 背景每帧跑 filter。
 */
function bakeDarkCanvas(raw) {
    const out = Buffer.alloc(raw.length);
    for (let i = 0; i < raw.length; i += 3) {
        const gray = 0.2126 * raw[i] + 0.7152 * raw[i + 1] + 0.0722 * raw[i + 2];
        const brightened = (255 - gray) * 0.6;
        const contrasted = (brightened - 127.5) * 0.92 + 127.5;
        const value = Math.max(0, Math.min(255, Math.round(contrasted)));
        out[i] = value;
        out[i + 1] = value;
        out[i + 2] = value;
    }
    return out;
}

function hash(buffer) {
    return createHash("sha256").update(buffer).digest("hex");
}

/**
 * 仅在像素/字节变化时写盘。PNG 比较解码后的 RGBA 像素，避免 optimize-images.yml 的 oxipng
 * 无损重编码改变文件字节后，本脚本又把文件改回去造成来回提交。
 */
async function writeIfChanged(filePath, buffer, {comparePixels = false} = {}) {
    if (existsSync(filePath)) {
        const current = readFileSync(filePath);
        let unchanged = current.equals(buffer);
        if (!unchanged && comparePixels) {
            try {
                const currentRaw = await sharp(current).ensureAlpha().raw().toBuffer();
                const nextRaw = await sharp(buffer).ensureAlpha().raw().toBuffer();
                unchanged = currentRaw.length === nextRaw.length && hash(currentRaw) === hash(nextRaw);
            } catch {
                unchanged = false;
            }
        }
        if (unchanged) return false;
    }
    mkdirSync(dirname(filePath), {recursive: true});
    writeFileSync(filePath, buffer);
    return true;
}

async function main() {
    for (const source of [
        LOGO_SOURCE,
        PAPER_SOURCE,
        SNOW_SOURCE,
    ]) {
        if (!existsSync(source)) throw new Error(`Missing image source: ${source}`);
    }

    const outputs = [];

    outputs.push({
        name: "favicon-32x32.png",
        buffer: await sharp(LOGO_SOURCE)
            .resize(32, 32, {kernel: "lanczos3"})
            .png({compressionLevel: 9, palette: true, quality: 100})
            .toBuffer(),
        comparePixels: true,
    });

    for (const size of [
        64,
        128,
        256,
    ]) {
        outputs.push({
            name: `maakedr-logo_${size}x${size}.webp`,
            buffer: await sharp(LOGO_SOURCE)
                .resize(size, size, {kernel: "lanczos3"})
                .webp({quality: 92, alphaQuality: 100, effort: 6})
                .toBuffer(),
        });
    }

    outputs.push({
        name: "kedr-paper-canvas.webp",
        buffer: await sharp(PAPER_SOURCE).webp({quality: 82, effort: 6}).toBuffer(),
    });

    const paperMeta = await sharp(PAPER_SOURCE).metadata();
    const paperRaw = await sharp(PAPER_SOURCE).removeAlpha().raw().toBuffer();
    const darkRaw = bakeDarkCanvas(paperRaw);
    outputs.push({
        name: "kedr-paper-canvas-dark.webp",
        buffer: await sharp(darkRaw, {raw: {width: paperMeta.width, height: paperMeta.height, channels: 3}})
            .webp({quality: 80, effort: 6})
            .toBuffer(),
    });

    outputs.push({
        name: "kedr-hero-snowfield.webp",
        buffer: await sharp(SNOW_SOURCE).webp({quality: 80, effort: 6}).toBuffer(),
    });

    let written = 0;
    let totalBytes = 0;
    for (const output of outputs) {
        totalBytes += output.buffer.length;
        if (await writeIfChanged(join(PUBLIC_IMAGES, output.name), output.buffer, output)) written += 1;
    }
    console.log(
        `[gen-docs-images] ${outputs.length} images ready (${written} updated, ${(totalBytes / 1024).toFixed(1)} KiB total)`,
    );
}

main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
});
