---
pageLayout: page
navbar: false
sidebar: false
title: 首页
description: MaaKEDR（《雪松》小助手）文档站：中文与英文用户手册、开发指南、协议文档。
head:
    - - script
      - {}
      - |
          const locale = /^zh(?:-|$)/i.test(navigator.language) ? 'zh' : 'en'
          location.replace('./' + locale + '/' + location.search + location.hash)
    - - noscript
      - {}
      - '<meta http-equiv="refresh" content="0;url=./en/">'
---
