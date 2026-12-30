/**
 * IONFOG — Kinetic 3D Scrollytelling Content Layer
 * Authentic engineering domains for 剡尧 (Yan Yao / Ionfog).
 * Zero fabricated employers, degrees, or production metrics.
 */

export const IDENTITY = {
  brand: 'IONFOG',
  name: '剡尧',
  nameLatin: 'YAN YAO',
  role: 'IT 基础设施 · 网络安全 · 自动化与 AI 系统工程',
  heroEyebrow: 'KINETIC INFRASTRUCTURE ARCHIVE · 2026',
  heroTitleEn: 'Silent order',
  heroTitleZh: '于混沌中，构建确定性。',
  heroLead:
    '横跨 Linux 与异构算力底座、网络与零信任边界、自动化诊断验证与 AI 工程工作流。向下滚动，穿行于五重实时粒子构型。',
  finaleEyebrow: 'END OF TRANSMISSION · READY TO BUILD',
  finaleTitle: '让底层系统，\n安静而精确地运转。',
  finaleLead:
    '完整脱敏案例细则与对应源码仓库正在持续归档，后续将按统一工程标准同步至 GitHub。',
  github: 'https://github.com/ionfog',
  location: 'CHINA · UTC+8',
  // Leave blank for graceful fallbacks (GitHub contact / A4 print dialog).
  email: '',
  pdfUrl: '',
};

export const STAGES = [
  { index: 0, code: '00', name: 'SINGULARITY', labelZh: '奇点序列' },
  { index: 1, code: '01', name: 'COMPUTE LATTICE', labelZh: '算力底座' },
  { index: 2, code: '02', name: 'ZERO-TRUST DOME', labelZh: '安全边界' },
  { index: 3, code: '03', name: 'TELEMETRY WAVE', labelZh: '遥测波场' },
  { index: 4, code: '04', name: 'HORIZON ECLIPSE', labelZh: '视界归档' },
];

export const CHAPTERS = [
  {
    id: 'compute',
    stageIndex: 1,
    code: '01',
    align: 'left',
    category: 'COMPUTE & CONTAINER INFRASTRUCTURE',
    titleZh: '异构算力与容器化底座',
    titleEn: 'Compute & Container Lattice',
    summary:
      '面向 Linux 与 GPU 节点的底层环境治理、容器编排隔离与分层可用性验收，将复杂的服务栈拆解为可独立证伪的运行层。',
    blueprint: 'lattice',
    schematic: 'HOST ── RUNTIME ── CONTAINER ── INGRESS',
    specs: [
      { label: '核心命题', text: '把主机、依赖、进程存活与业务入口解耦，杜绝“盲目重启掩盖真实根因”。' },
      { label: '工程方法', text: '建立标准化节点基线与 Docker Compose 隔离环境，分层验证存活、就绪与业务响应。' },
      { label: '验收基线', text: '变更与恢复均沿原访问路径完成复测，如实分离现场证据与演练预期。' },
    ],
    tags: ['Linux', 'GPU Nodes', 'Docker Compose', 'Health Probes'],
    repoStatus: '脱敏仓库整理中 · 将同步至 GitHub',
    repoUrl: 'https://github.com/ionfog',
  },
  {
    id: 'security',
    stageIndex: 2,
    code: '02',
    align: 'right',
    category: 'NETWORK & ZERO-TRUST BOUNDARIES',
    titleZh: '网络拓扑与零信任边界',
    titleEn: 'Zero-Trust Access Dome',
    summary:
      '以分段隔离、最小权限与可审计的远程通道构筑防御纵深，确保每一次访问与生产变更都有明确边界和回退路径。',
    blueprint: 'dome',
    schematic: 'IDENTITY ── POLICY ── TUNNEL ── SEGMENT',
    specs: [
      { label: '核心命题', text: '隧道握手或端口连通绝不等于安全与业务就绪，必须划分清晰信任域。' },
      { label: '工程方法', text: '收敛暴露面，将临时调试与长期管理通道彻底分离，严格管控凭证与权限粒度。' },
      { label: '验收基线', text: '所有关键网络调整配备变更单与快速回滚基线，确保业务连续性优先。' },
    ],
    tags: ['Segmentation', 'Least Privilege', 'SSH / TLS', 'Change Rollback'],
    repoStatus: '脱敏仓库整理中 · 将同步至 GitHub',
    repoUrl: 'https://github.com/ionfog',
  },
  {
    id: 'telemetry',
    stageIndex: 3,
    code: '03',
    align: 'left',
    category: 'AUTOMATION & DETERMINISTIC REPLAY',
    titleZh: '自动化诊断与遥测波场',
    titleEn: 'Telemetry Wavefield & Replay',
    summary:
      '以零侵入脚本执行环境巡检与隔离态离线回放，重点校验缺样、乱序、闪断恢复与临界阈值对状态判断的影响。',
    blueprint: 'wave',
    schematic: 'CAPTURE ── NORMALIZE ── REPLAY ── ASSERT',
    interactiveWave: true,
    specs: [
      { label: '核心命题', text: '监控判断不能只依赖理想样本；无数据盲区绝不能被误计入连续状态。' },
      { label: '工程方法', text: '使用 Python 标准库与 Shell 编写轻量诊断与确定性回放用例，零触碰生产设备。' },
      { label: '验收基线', text: '覆盖连续态、采样缺失、短时恢复、输入乱序与阈值临界点 5 类边界条件。' },
    ],
    tags: ['Python Stdlib', 'Shell Automation', 'Offline Replay', 'Edge Cases'],
    repoStatus: '脱敏仓库整理中 · 将同步至 GitHub',
    repoUrl: 'https://github.com/ionfog',
  },
];

export const WAVE_MODES = [
  {
    id: 'harmonic',
    label: '稳态谐振',
    code: 'HARMONIC',
    waveMode: 0.0,
    turbulence: 0.22,
    note: '低扰动稳态波场：相位连续、边界清晰。',
  },
  {
    id: 'disturb',
    label: '扰动注入',
    code: 'PERTURB',
    waveMode: 1.0,
    turbulence: 0.86,
    note: '高频扰动注入：检验缺样、乱序与临界波动下的韧性。',
  },
  {
    id: 'converge',
    label: '收敛复核',
    code: 'CONVERGE',
    waveMode: 2.0,
    turbulence: 0.14,
    note: '恢复收敛态：波幅逐步回落并重建可验证确定性。',
  },
];

export const ARCHIVE_ITEMS = [
  {
    id: 'arch-compute',
    code: '01',
    stagePreview: 1,
    domain: '异构算力与容器化底座',
    domainEn: 'Linux & GPU Nodes',
    deliverable: 'Baseline / Drill',
    summary: '面向 Linux 与 GPU 节点的运行环境基线、容器编排隔离、分层健康检查及故障演练复盘。',
    schematic: 'HOST ── RUNTIME ── CONTAINER ── INGRESS',
    specs: [
      { label: '适用场景', text: 'GPU 训练/推理节点环境排查、多容器依赖异常恢复与可复现部署。' },
      { label: '方法沉淀', text: '以分层排查清单隔离主机、容器、依赖与入口问题，避免盲目操作。' },
      { label: '当前状态', text: '脱敏细则与示例仓库整理中，后续同步上线至 GitHub。' },
    ],
    tags: ['Linux', 'GPU', 'Docker Compose'],
  },
  {
    id: 'arch-security',
    code: '02',
    stagePreview: 2,
    domain: '网络拓扑与零信任边界',
    domainEn: 'Network & Access Security',
    deliverable: 'Topology / Policy',
    summary: '内外网分段隔离、远程隧道链路审计、最小权限访问控制矩阵与可回退变更规范。',
    schematic: 'IDENTITY ── POLICY ── TUNNEL ── SEGMENT',
    specs: [
      { label: '适用场景', text: '办公/实验/机房多域隔离、远程运维接入治理与权限收口。' },
      { label: '方法沉淀', text: '严格落实最小权限与变更前备份、变更后验证、异常即回滚机制。' },
      { label: '当前状态', text: '脱敏拓扑与基线模板整理中，后续同步上线至 GitHub。' },
    ],
    tags: ['Zero-Trust', 'TLS / SSH', 'Segmentation'],
  },
  {
    id: 'arch-telemetry',
    code: '03',
    stagePreview: 3,
    domain: '自动化诊断与离线回放',
    domainEn: 'Python & Telemetry Replay',
    deliverable: 'Script / Test Suite',
    summary: '用 Python 标准库与 Shell 打造的巡检工具、遥测离线回放框架及 5 类边界条件验证套件。',
    schematic: 'CAPTURE ── NORMALIZE ── REPLAY ── ASSERT',
    specs: [
      { label: '适用场景', text: '环境健康巡检、UPS/传感器遥测状态判断校验与无风险离线演练。' },
      { label: '方法沉淀', text: '不依赖重型第三方包，强调可读、可测、可回滚与明确执行边界。' },
      { label: '当前状态', text: '脱敏测试集整理中，后续同步上线至 GitHub。' },
    ],
    tags: ['Python', 'Shell', 'Boundary Tests'],
  },
  {
    id: 'arch-ai',
    code: '04',
    stagePreview: 4,
    domain: 'AI 运维工作流与知识工程',
    domainEn: 'AI Ops & Runbooks',
    deliverable: 'Knowledge / SOP',
    summary: '把排障结论、变更经验与 SOP 沉淀为结构化、可检索、可校验的长期工程知识资产。',
    schematic: 'INCIDENT ── SYNTHESIS ── INDEX ── REUSE',
    specs: [
      { label: '适用场景', text: '小团队 IT 规范化建设、重复排查流程提效与新工具安全上手。' },
      { label: '方法沉淀', text: '将经验转化为标准化卡片、验证门槛与可复用 Prompt / 自动化工作流。' },
      { label: '当前状态', text: '结构化模板与脱敏案例整理中，后续同步上线至 GitHub。' },
    ],
    tags: ['Runbooks', 'Knowledge Ops', 'AI Workflows'],
  },
];
