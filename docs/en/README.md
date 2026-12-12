---
icon: ic:round-home
index: true
home: true
# 首页不用 frontmatter 的 title：hero 的 name 已经渲染出 <h1>MaaKEDR</h1>，
# 这里再写一遍只会让 <title> 变成 "MaaKEDR | 雪松小助手 MaaKEDR · ..."（项目名重复两次）。
description: MaaKEDR is an automation assistant for the game KEDR, built on MaaFramework with image recognition and simulated input. It automates game launch, reward claiming, resource farming and PvP battles.
dir:
    order: 0
config:
    - type: hero
      full: true
      hero:
          name: MaaKEDR
          tagline: KEDR Automation Assistant
          text: Let MaaKEDR log in, claim rewards and farm resources while you take a break from the daily grind.
          actions:
              - theme: brand
                text: Download
                link: "#quick-download"
                icon: ri:download-cloud-2-line
              - theme: alt
                text: Quick Start
                link: /en/manual/newbie.html
                icon: ri:guide-fill
              - theme: alt
                text: Protocols
                link: /en/protocol/overview.html
                icon: ri:tools-fill
              - theme: alt
                text: GitHub
                link: https://github.com/APPLe-DF/MaaKEDR
                icon: ri:github-fill
    - type: HomePointerField
    - type: HomeFX
    - type: HomeDownload
      title: Quick Download
      lang: en
    - type: HomeStats
      title: Project Scale
      lang: en
    - type: features
      title: Feature List
      description: Select a task to see how it works and what you can configure.
      features:
          - title: Game Launch
            link: /en/protocol/startup.html
            icon: ri:play-circle-line
            details: Game Launch → Login → Main Interface
          - title: Claim Rewards
            link: /en/protocol/claim-rewards.html
            icon: ri:gift-line
            details: Daily/Weekly, Battle Pass, Mailbox, Dispatch
          - title: Resource Farming
            link: /en/protocol/farm-resources.html
            icon: ri:fire-line
            details: Auto battle loop + stamina handling
          - title: Remaining Stamina
            link: /en/protocol/farm-resources.html#remaining-stamina
            icon: ic:outline-fast-forward
            details: Use remaining stamina on repeat runs
          - title: PvP Auto Battle
            link: /en/protocol/pvp.html
            icon: ri:sword-line
            details: Automatically completes arena battles
          - title: Event Stages & Shop
            link: /en/protocol/event-stage.html
            icon: ri:treasure-map-line
            details: Event stage progression + shop exchange
          - title: Stamina Info
            link: /en/protocol/stamina-info.html
            icon: ri:heart-pulse-line
            details: Reads home-screen stamina and reports refill time
    - type: features
      title: Documentation
      description: Pick an entry point — get it running first, then tune the flow, then check the contracts.
      features:
          - title: Newbie Guide
            icon: ri:compass-2-line
            details: Setup, interface overview, your first task
            link: /en/manual/newbie.html
          - title: User Manual
            icon: ri:book-2-line
            details: Connection, features, FAQ, Mirror酱
            link: /en/manual/
          - title: Development Guide
            icon: ri:code-s-line
            details: Pipeline, custom nodes, project structure, setup
            link: /en/develop/
          - title: Protocol
            icon: ri:file-list-3-line
            details: Task input/output and resource conventions
            link: /en/protocol/
          - title: Vibe Coding
            icon: ri:robot-2-line
            details: Our AI-assisted development mode
            link: /en/develop/vibe-coding.html
          - title: Bug Fixing
            icon: ri:bug-line
            details: Locating and resolving common errors
            link: /en/develop/fix.html
    - type: features
      title: Community
      description: Come chat if something breaks, and drop a star on the repository if it does not.
      features:
          - title: MaaFramework
            icon: ri:cpu-line
            details: The image-recognition automation framework powering this project
            link: https://github.com/MaaXYZ/MaaFramework
          - title: M9A
            icon: ri:star-line
            details: Excellent community project with valuable reference implementations
            link: https://github.com/MAA1999/M9A
          - title: QQ Group
            icon: ri:qq-line
            details: 1051890489 · chat and issue feedback
            link: https://qm.qq.com/q/clvWu1RoWI
---
