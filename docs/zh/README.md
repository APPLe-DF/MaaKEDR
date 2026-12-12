---
icon: ic:round-home
index: true
home: true
# 首页不用 frontmatter 的 title：hero 的 name 已经渲染出 <h1>MaaKEDR</h1>，
# 这里再写一遍只会让 <title> 变成 "MaaKEDR | 雪松小助手 MaaKEDR · ..."（项目名重复两次）。
description: 雪松小助手（MaaKEDR）是《雪松》游戏的自动化工具，基于 MaaFramework 实现图像识别与模拟控制，支持启动游戏、领取奖励、资源刷取、PvP 对战等任务的自动完成。
dir:
    order: 0
config:
    - type: hero
      full: true
      hero:
          name: MaaKEDR
          tagline: 雪松小助手
          text: 自动登录、领取奖励、刷取资源。把《雪松》的日常交给 MaaKEDR，留点时间给自己。
          actions:
              - theme: brand
                text: 下载最新版
                link: "#quick-download"
                icon: ri:download-cloud-2-line
              - theme: alt
                text: 新手指南
                link: /zh/manual/newbie.html
                icon: ri:guide-fill
              - theme: alt
                text: 功能协议
                link: /zh/protocol/overview.html
                icon: ri:tools-fill
              - theme: alt
                text: GitHub 仓库
                link: https://github.com/APPLe-DF/MaaKEDR
                icon: ri:github-fill
    - type: HomePointerField
    - type: HomeFX
    - type: HomeDownload
      title: 快捷下载
      lang: zh
    - type: HomeStats
      title: 项目规模
      lang: zh
    - type: features
      title: 功能列表
      description: 选择任务，查看运行流程和配置选项。
      features:
          - title: 启动游戏
            link: /zh/protocol/startup.html
            icon: ri:play-circle-line
            details: 启动游戏 → 登录 → 主界面
          - title: 领取奖励
            link: /zh/protocol/claim-rewards.html
            icon: ri:gift-line
            details: 每日/每周、战令、邮箱、派遣
          - title: 资源刷取
            link: /zh/protocol/farm-resources.html
            icon: ri:fire-line
            details: 自动战斗循环 + 体力处理
          - title: 剩余体力刷取
            link: /zh/protocol/farm-resources.html#剩余体力刷取
            icon: ic:outline-fast-forward
            details: 固定清空体力，刷尽剩余体力
          - title: PvP 自动对战
            link: /zh/protocol/pvp.html
            icon: ri:sword-line
            details: 自动完成竞技场对战
          - title: 活动关卡与商店
            link: /zh/protocol/event-stage.html
            icon: ri:treasure-map-line
            details: 活动关卡推进 + 活动商店兑换
          - title: 体力信息
            link: /zh/protocol/stamina-info.html
            icon: ri:heart-pulse-line
            details: 读取主界面体力并提示回满时间
    - type: features
      title: 文档导航
      description: 按需选择入口 — 先用起来，再改流程，最后对协议。
      features:
          - title: 新手指南
            icon: ri:compass-2-line
            details: 环境准备、界面总览、运行第一个任务
            link: /zh/manual/newbie.html
          - title: 用户手册
            icon: ri:book-2-line
            details: 连接配置、功能介绍、FAQ、Mirror酱
            link: /zh/manual/
          - title: 开发指南
            icon: ri:code-s-line
            details: Pipeline、自定义节点、项目结构、环境搭建
            link: /zh/develop/
          - title: 协议文档
            icon: ri:file-list-3-line
            details: 各任务的输入输出与资源约定
            link: /zh/protocol/
          - title: Vibe Coding
            icon: ri:robot-2-line
            details: 本项目的 AI 辅助开发模式
            link: /zh/develop/vibe-coding.html
          - title: Bug 排查
            icon: ri:bug-line
            details: 常见报错的定位方法与解决办法
            link: /zh/develop/fix.html
    - type: features
      title: 社区与鸣谢
      description: 遇到问题欢迎来群里聊，觉得项目好用就顺手给仓库点个星星。
      features:
          - title: MaaFramework
            icon: ri:cpu-line
            details: 驱动本项目的图像识别自动化框架
            link: https://github.com/MaaXYZ/MaaFramework
          - title: M9A
            icon: ri:star-line
            details: 优秀的社区项目，提供了大量参考实现
            link: https://github.com/MAA1999/M9A
          - title: QQ 交流群
            icon: ri:qq-line
            details: 1051890489 · 使用交流与问题反馈
            link: https://qm.qq.com/q/clvWu1RoWI
---
