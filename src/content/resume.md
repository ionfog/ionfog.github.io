---
name: 剡尧
nameLatin: Yan Yao
pinyin: yanyao
alias: Ionfog
position: IT 运维
specialties:
  - 容器服务排障
  - UPS 监控验证
intro: 从远程服务恢复到 UPS 遥测回放，专注服务可用性、容器依赖故障和监控状态判断。
github: https://github.com/ionfog
website: https://ionfog.github.io/
skills:
  - id: troubleshooting
    project: service
    title: 服务排障
    icon: monitor
    description: 按远程访问路径分层检查隧道、容器服务和业务响应，恢复后沿原路径复测。
  - id: containers
    project: service
    title: 容器故障演练
    icon: box
    description: 用 Docker Compose 搭建 Web 应用与依赖服务，分别验证存活、就绪和业务响应。
  - id: automation
    project: ups
    title: Python 与自动化测试
    icon: terminal
    description: 用 Python 标准库回放 UPS 遥测数据，测试缺样、乱序、供电恢复和临界值。
  - id: documentation
    project: service
    title: 运维文档
    icon: document
    description: 整理分层检查清单、故障场景和验收预期，分别记录现场证据与实验结果。
projects:
  - id: service
    label: SERVICE RECOVERY
    summary: 演练中断开依赖，预期存活检查返回 HTTP 200，就绪检查和业务请求返回 HTTP 503。
    detailLabel: 排查与验收记录
    title: 远程服务恢复与容器依赖故障演练
    observations:
      - label: 现场观察
        text: 排查远程访问异常时发现隧道仍有握手记录。处理容器服务异常后，业务恢复访问。现场证据尚不足以确认所有症状是否来自同一根因。
      - label: 演练方法
        text: 将排查过程整理成分层检查表，使用 Docker Compose 搭建包含 Web 应用和依赖服务的演练环境。用脚本采集正常、依赖中断、依赖恢复三个阶段的响应。
      - label: 验收预期
        text: 在演练中，用三类检查区分进程状态与业务可用性。依赖中断时，存活检查预期返回 HTTP 200，就绪检查与业务请求预期返回 HTTP 503。依赖恢复后，从原访问路径复核业务响应。
    tools: [Docker Compose, HTTP 健康检查, 分层排查清单, 演练脚本与验收流程]
    scope: 状态码为演练预期，现场记录未提供对应实测值。
    href: /service/
  - id: ups
    label: TELEMETRY REPLAY
    summary: 第 60 秒，样本完整时进入人工复核。缺少第 30 秒的样本时，程序继续观察。
    detailLabel: 回放与测试记录
    title: UPS 遥测中断与供电状态离线回放
    observations:
      - label: 实现方式
        text: 使用 Python 标准库编写离线回放脚本，验证连续电池供电与遥测采样缺失两种情况下的状态判断。
      - label: 场景对照
        text: 在测试场景中，第 0、30、60 秒均有电池供电样本时，程序进入人工复核状态。缺少第 30 秒样本时，程序在第 60 秒仍保持观察，避免将无数据时段计入连续供电时间。
      - label: 测试范围
        text: 在隔离环境中通过 5 项测试，覆盖连续电池供电、采样缺失、短时断电后恢复、输入乱序和临界值。测试范围限于离线回放。
    tools: [Python 标准库, 离线遥测回放脚本, 边界条件测试]
    scope: 脚本不连接真实设备，不执行关机。时间参数仅用于回放。
    href: /ups/
---

我关注服务能否真正恢复，以及监控数据是否足以支持判断。把远程访问排障整理成分层清单，用 Docker Compose 演练依赖中断与恢复，用 Python 回放 UPS 遥测数据，验证缺样、乱序和供电恢复对判断的影响。
