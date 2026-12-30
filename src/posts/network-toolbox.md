---
title: Network Toolbox · Windows 网络诊断与对比
tag: 网络运维
published: true
order: 30
home: true
resume: false
page: true
label: NETWORK DIAGNOSTICS
summary: 将网络配置摘要和连通性采样写成报告，用相同条件对比调整前后的变化。
tools: [Python 标准库, Windows PowerShell]
scope: 页面示例来自离线合成数据。实测模式支持 Windows IPv4。
---

## 项目背景

Windows 网络排查中，单次测速容易受到时段、负载和测试位置影响。工具将同一台电脑、同一目标的两阶段观测并排记录，便于判断某项调整前后有哪些指标发生变化。

## 采集与实现

- Windows PowerShell 提供适配器、IPv4 路由、网关、DNS 配置和无线接口摘要。Python 标准库处理参数、样本统计与报告生成。
- 指定单个目标后，可检查 DNS 解析、采集 ICMP 往返延迟和未应答比例，并按需检查目标上的一个 TCP 端口。
- 两阶段模式在操作者调整一个条件后重新采样，输出 Markdown、JSON 和 CSV。离线演示使用固定合成场景，无需访问实际目标。

## 离线示例

在仓库根目录运行。

```sh
python toolbox.py --demo normal --compare congestion
```

以下数据来自仓库的合成示例，比较预设的正常与拥塞场景。

| 指标 | 正常（A） | 模拟拥塞（B） |
| --- | ---: | ---: |
| 平均往返延迟 | 12 ms | 125 ms |
| 第 95 百分位往返延迟 | 14 ms | 195 ms |
| ICMP 丢包率 | 0% | 20% |

## 使用边界

ICMP 无应答也可能来自过滤。无线协商速率无法直接衡量实际吞吐量。对比结果用于发现变化，定位根因仍需补充观察和复测。

[公开源码](https://github.com/ionfog/network-toolbox) · [示例报告](https://github.com/ionfog/network-toolbox/blob/main/examples/report.md) · [中文说明](https://github.com/ionfog/network-toolbox/blob/main/README_CN.md)
