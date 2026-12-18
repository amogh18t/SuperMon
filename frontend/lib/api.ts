export interface UserStory {
  id: string;
  epic_id: string;
  title: string;
  description: string;
  acceptance_criteria: string[];
  story_points: number;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Backlog' | 'Ready' | 'In Progress' | 'Testing' | 'Done';
  assigned_agent?: string;
}

export interface Epic {
  id: string;
  project_id: string;
  title: string;
  description: string;
  status: 'Planning' | 'In Progress' | 'Completed';
  progress: number;
  stories: UserStory[];
}

export interface Project {
  id: string;
  raw_id?: number;
  name: string;
  description: string;
  status: 'Active' | 'Planning' | 'Completed' | 'On Hold';
  progress: number;
  github_repo: string;
  updated_at: string;
  epics: Epic[];
}

export interface AgentInfo {
  id: string;
  name: string;
  role: string;
  status: 'Online' | 'Busy' | 'Idle' | 'Error';
  current_task: string;
  completed_tasks: number;
  avg_latency: string;
  success_rate: number;
  tools: string[];
}

export interface MCPServer {
  id: string;
  name: string;
  category: 'Code & VCS' | 'Knowledge' | 'Database' | 'Cache & Queue' | 'Messaging';
  status: 'Connected' | 'Degraded' | 'Disconnected';
  latency: string;
  uptime: string;
  active_tools: number;
  endpoint: string;
  last_sync: string;
  detail?: string;
}

export interface ActivityItem {
  id: string;
  agent: string;
  action: string;
  target: string;
  timestamp: string;
  type: 'agent' | 'mcp' | 'project' | 'comms';
  status: 'success' | 'warning' | 'info';
}

export interface MeetingRecord {
  id: string;
  raw_id?: number;
  project_id?: number;
  title: string;
  date: string;
  participants: string[];
  summary: string;
  action_items: { id: string; text: string; converted: boolean; assignee: string }[];
  channel: 'Slack' | 'WhatsApp' | 'Zoom Sync';
}

export const API_BASE = '/api/v1';

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    raw_id: 1,
    name: 'SuperMon Autonomous SDLC Core',
    description: 'End-to-end multi-agent software engineering platform with MCP orchestration.',
    status: 'Active',
    progress: 72,
    github_repo: 'amogh18t/supermon',
    updated_at: '2 mins ago',
    epics: [
      {
        id: 'epic-101',
        project_id: 'proj-1',
        title: 'Multi-Agent Orchestration Engine',
        description: 'Implement handoff protocol between Requirements, Planning, Dev, Testing, and Comms agents.',
        status: 'In Progress',
        progress: 80,
        stories: [
          {
            id: 'US-101',
            epic_id: 'epic-101',
            title: 'Natural Language to Structured PRD Parser',
            description: 'As a Product Owner, I want raw meeting notes converted into structured epics automatically.',
            acceptance_criteria: ['Extracts functional requirements', 'Syncs to Notion MCP'],
            story_points: 5,
            priority: 'Critical',
            status: 'Done',
            assigned_agent: 'Requirements Agent',
          },
          {
            id: 'US-102',
            epic_id: 'epic-101',
            title: 'Automated Sprint Capacity & Story Point Estimator',
            description: 'Calculate velocity and assign story points using historical GitHub commit metrics.',
            acceptance_criteria: ['Assigns Fibonacci points', 'Balances dependency graph'],
            story_points: 8,
            priority: 'High',
            status: 'In Progress',
            assigned_agent: 'Planning Agent',
          },
          {
            id: 'US-103',
            epic_id: 'epic-101',
            title: 'Autonomous PR Generation & Code Review Hook',
            description: 'Generate feature branches and submit PRs via GitHub MCP server.',
            acceptance_criteria: ['Passes ruff/flake8 lint', 'Creates GitHub PR'],
            story_points: 13,
            priority: 'Critical',
            status: 'Testing',
            assigned_agent: 'Development Agent',
          },
        ],
      },
      {
        id: 'epic-102',
        project_id: 'proj-1',
        title: 'MCP Server Mesh & Resilience',
        description: 'Zero-downtime connection pooling for PostgreSQL, Redis, GitHub, Notion, Slack, and WhatsApp.',
        status: 'In Progress',
        progress: 60,
        stories: [
          {
            id: 'US-104',
            epic_id: 'epic-102',
            title: 'Redis Pub/Sub State Bus for Agent Locks',
            description: 'Prevent race conditions when multiple agents update the same User Story.',
            acceptance_criteria: ['Sub-5ms lock acquisition', 'Auto-TTL recovery'],
            story_points: 5,
            priority: 'High',
            status: 'Ready',
            assigned_agent: 'Development Agent',
          },
          {
            id: 'US-105',
            epic_id: 'epic-102',
            title: 'Pytest Regression Suite Auto-Generator',
            description: 'Generate unit and integration tests for all FastAPI endpoints.',
            acceptance_criteria: ['>85% coverage', 'Runs on pre-commit'],
            story_points: 8,
            priority: 'Medium',
            status: 'Backlog',
            assigned_agent: 'Testing Agent',
          },
        ],
      },
    ],
  },
  {
    id: 'proj-2',
    raw_id: 2,
    name: 'FinOps Real-Time Telemetry Pipeline',
    description: 'High-throughput event streaming and anomaly detection microservice.',
    status: 'Planning',
    progress: 34,
    github_repo: 'amogh18t/finops-stream',
    updated_at: '18 mins ago',
    epics: [
      {
        id: 'epic-201',
        project_id: 'proj-2',
        title: 'Ingestion & Schema Registry',
        description: 'Validate incoming telemetry payloads and store aggregates in PostgreSQL.',
        status: 'Planning',
        progress: 35,
        stories: [
          {
            id: 'US-201',
            epic_id: 'epic-201',
            title: 'PostgreSQL Timescale Partitioning Setup',
            description: 'Optimize table indexing for high-frequency write workloads.',
            acceptance_criteria: ['Partition by day', 'Index on tenant_id'],
            story_points: 5,
            priority: 'High',
            status: 'In Progress',
            assigned_agent: 'Development Agent',
          },
        ],
      },
    ],
  },
];

export const INITIAL_AGENTS: AgentInfo[] = [
  {
    id: 'requirements_agent',
    name: 'Requirements Agent',
    role: 'PRD Extraction & Stakeholder Alignment',
    status: 'Online',
    current_task: 'Synthesizing Notion specs for SuperMon Core v2.4',
    completed_tasks: 142,
    avg_latency: '1.2s',
    success_rate: 99.2,
    tools: ['notion_mcp', 'slack_mcp', 'postgresql_mcp'],
  },
  {
    id: 'planning_agent',
    name: 'Planning Agent',
    role: 'Epic Breakdown, DAG Scheduling & Estimation',
    status: 'Busy',
    current_task: 'Decomposing Epic-102 into atomic User Stories',
    completed_tasks: 118,
    avg_latency: '1.8s',
    success_rate: 98.4,
    tools: ['postgresql_mcp', 'github_mcp', 'notion_mcp'],
  },
  {
    id: 'development_agent',
    name: 'Development Agent',
    role: 'Code Synthesis, Refactoring & GitHub PRs',
    status: 'Busy',
    current_task: 'Opening PR #48: Redis MCP connection pooling',
    completed_tasks: 319,
    avg_latency: '3.4s',
    success_rate: 96.8,
    tools: ['github_mcp', 'postgresql_mcp', 'redis_mcp'],
  },
  {
    id: 'testing_agent',
    name: 'Testing Agent',
    role: 'Pytest Generation, QA Validation & Security Audit',
    status: 'Online',
    current_task: 'Running integration suite on US-103 branch',
    completed_tasks: 276,
    avg_latency: '2.1s',
    success_rate: 99.6,
    tools: ['github_mcp', 'postgresql_mcp', 'redis_mcp'],
  },
  {
    id: 'communication_agent',
    name: 'Communication Agent',
    role: 'Standup Digests, Slack/WhatsApp Alerts & Minutes',
    status: 'Online',
    current_task: 'Broadcasting daily sprint velocity to #eng-supermon',
    completed_tasks: 410,
    avg_latency: '0.8s',
    success_rate: 99.9,
    tools: ['slack_mcp', 'whatsapp_mcp', 'notion_mcp'],
  },
];

export const INITIAL_MCP_SERVERS: MCPServer[] = [
  {
    id: 'github_mcp',
    name: 'GitHub MCP',
    category: 'Code & VCS',
    status: 'Connected',
    latency: '38ms',
    uptime: '99.98%',
    active_tools: 12,
    endpoint: 'mcp://github_mcp:8081',
    last_sync: '12s ago',
  },
  {
    id: 'notion_mcp',
    name: 'Notion MCP',
    category: 'Knowledge',
    status: 'Connected',
    latency: '64ms',
    uptime: '99.91%',
    active_tools: 9,
    endpoint: 'mcp://notion_mcp:8082',
    last_sync: '24s ago',
  },
  {
    id: 'postgresql_mcp',
    name: 'PostgreSQL MCP',
    category: 'Database',
    status: 'Connected',
    latency: '4ms',
    uptime: '100%',
    active_tools: 15,
    endpoint: 'mcp://postgresql_mcp:5432',
    last_sync: '2s ago',
  },
  {
    id: 'redis_mcp',
    name: 'Redis MCP',
    category: 'Cache & Queue',
    status: 'Connected',
    latency: '1.2ms',
    uptime: '100%',
    active_tools: 8,
    endpoint: 'mcp://redis_mcp:6379',
    last_sync: '1s ago',
  },
  {
    id: 'slack_mcp',
    name: 'Slack MCP',
    category: 'Messaging',
    status: 'Connected',
    latency: '52ms',
    uptime: '99.95%',
    active_tools: 7,
    endpoint: 'mcp://slack_mcp:8085',
    last_sync: '8s ago',
  },
  {
    id: 'whatsapp_mcp',
    name: 'WhatsApp MCP',
    category: 'Messaging',
    status: 'Connected',
    latency: '79ms',
    uptime: '99.82%',
    active_tools: 6,
    endpoint: 'mcp://whatsapp_mcp:8086',
    last_sync: '41s ago',
  },
];

export const INITIAL_ACTIVITY: ActivityItem[] = [
  {
    id: 'act-1',
    agent: 'Development Agent',
    action: 'Pushed 4 commits & opened PR #48',
    target: 'amogh18t/supermon (feat/redis-lock)',
    timestamp: 'Just now',
    type: 'agent',
    status: 'success',
  },
  {
    id: 'act-2',
    agent: 'Testing Agent',
    action: 'Executed 42 pytest assertions (100% pass)',
    target: 'US-103: Autonomous PR Hook',
    timestamp: '3 mins ago',
    type: 'agent',
    status: 'success',
  },
  {
    id: 'act-3',
    agent: 'Planning Agent',
    action: 'Generated 3 User Stories & estimated 26 pts',
    target: 'Epic-101: Multi-Agent Orchestration',
    timestamp: '11 mins ago',
    type: 'project',
    status: 'info',
  },
  {
    id: 'act-4',
    agent: 'Communication Agent',
    action: 'Dispatched Sprint Blocker Alert via Slack & WhatsApp',
    target: '#eng-supermon / Team Lead',
    timestamp: '24 mins ago',
    type: 'comms',
    status: 'warning',
  },
  {
    id: 'act-5',
    agent: 'Notion MCP',
    action: 'Bi-directional sync completed for Architecture PRD',
    target: 'Workspace / SuperMon Specs',
    timestamp: '42 mins ago',
    type: 'mcp',
    status: 'success',
  },
];

export const INITIAL_MEETINGS: MeetingRecord[] = [
  {
    id: 'mtg-1',
    title: 'Sprint 14 Architecture & Agent Handoff Sync',
    date: 'Today, 10:30 AM',
    participants: ['Amogh T.', 'Requirements Agent', 'Planning Agent'],
    channel: 'Slack',
    summary:
      'Aligned on low-latency state locking using Redis MCP and finalized acceptance criteria for autonomous execution.',
    action_items: [
      {
        id: 'ai-1',
        text: 'Add retry backoff to WhatsApp MCP webhook dispatcher',
        converted: false,
        assignee: 'Development Agent',
      },
      {
        id: 'ai-2',
        text: 'Benchmark PostgreSQL connection pool under 50 concurrent agent runs',
        converted: false,
        assignee: 'Testing Agent',
      },
      {
        id: 'ai-3',
        text: 'Sync updated Epic-102 roadmap to Notion executive board',
        converted: true,
        assignee: 'Requirements Agent',
      },
    ],
  },
  {
    id: 'mtg-2',
    title: 'Daily Autonomous Standup Digest',
    date: 'Yesterday, 06:00 PM',
    participants: ['All 5 SuperMon Agents', 'Engineering Lead'],
    channel: 'WhatsApp',
    summary:
      'Completed 18 story points across 3 epics. Zero regression failures detected in pre-commit hooks.',
    action_items: [
      {
        id: 'ai-4',
        text: 'Generate schema migration script for meeting telemetry table',
        converted: false,
        assignee: 'Development Agent',
      },
    ],
  },
];

// LIVE CONNECTIVITY FUNCTIONS WITH SAFE FALLBACKS
export async function checkBackendConnection(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${API_BASE}/health`, { signal: controller.signal });
    clearTimeout(timeout);
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchLiveProjects(): Promise<Project[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${API_BASE}/projects/hierarchy`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return INITIAL_PROJECTS;
    const data = await res.json();
    return Array.isArray(data) && data.length > 0 ? data : INITIAL_PROJECTS;
  } catch {
    return INITIAL_PROJECTS;
  }
}

export async function fetchLiveAgents(): Promise<AgentInfo[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${API_BASE}/agents/status`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return INITIAL_AGENTS;
    const data = await res.json();
    return Array.isArray(data.agents) && data.agents.length > 0 ? data.agents : INITIAL_AGENTS;
  } catch {
    return INITIAL_AGENTS;
  }
}

export async function fetchLiveMCPServers(): Promise<MCPServer[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${API_BASE}/communication/mcp-status`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return INITIAL_MCP_SERVERS;
    const data = await res.json();
    return Array.isArray(data.servers) && data.servers.length > 0 ? data.servers : INITIAL_MCP_SERVERS;
  } catch {
    return INITIAL_MCP_SERVERS;
  }
}

export async function fetchLiveMeetings(): Promise<MeetingRecord[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${API_BASE}/meetings`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return INITIAL_MEETINGS;
    const data = await res.json();
    return Array.isArray(data) && data.length > 0 ? data : INITIAL_MEETINGS;
  } catch {
    return INITIAL_MEETINGS;
  }
}

export async function createProject(payload: {
  name: string;
  description: string;
  github_repo_url: string;
}): Promise<Project | null> {
  try {
    const res = await fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const created = await res.json();
    const hierarchyRes = await fetch(`${API_BASE}/projects/${created.id}/hierarchy`);
    if (hierarchyRes.ok) {
      return await hierarchyRes.json();
    }
    return null;
  } catch {
    return null;
  }
}

export async function createUserStory(payload: {
  epic_id: number;
  title: string;
  priority: UserStory['priority'];
  points: number;
  status?: UserStory['status'];
}): Promise<UserStory | null> {
  try {
    const res = await fetch(`${API_BASE}/user-stories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        epic_id: payload.epic_id,
        title: payload.title,
        description: 'Created via Agile Workspace.',
        acceptance_criteria: ['Unit tests added', 'Code reviewed by Testing Agent'],
        priority: payload.priority,
        status: payload.status || 'Ready',
        points: payload.points,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      id: `US-${data.id}`,
      epic_id: `epic-${data.epic_id}`,
      title: data.title,
      description: data.description || 'Created via Agile Workspace.',
      acceptance_criteria: data.acceptance_criteria || ['Unit tests added'],
      story_points: data.points || payload.points,
      priority: (data.priority || payload.priority) as UserStory['priority'],
      status: (data.status || 'Ready') as UserStory['status'],
      assigned_agent: 'Development Agent',
    };
  } catch {
    return null;
  }
}

export async function updateUserStoryStatus(
  storyId: string,
  status: UserStory['status']
): Promise<boolean> {
  try {
    const rawId = Number(storyId.replace(/^US-/, ''));
    if (!Number.isFinite(rawId) || rawId <= 0) return false;
    const res = await fetch(`${API_BASE}/user-stories/${rawId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function convertActionItem(payload: {
  text: string;
  project_id?: number;
  meeting_id?: number;
  action_item_id?: string;
}): Promise<{ story_id: string } | null> {
  try {
    const res = await fetch(`${API_BASE}/meetings/convert-action-item`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function pingMCPServer(serverId: string): Promise<{
  latency: string;
  status: MCPServer['status'];
  detail?: string;
  message?: string;
}> {
  try {
    const res = await fetch(`${API_BASE}/communication/mcp-ping/${serverId}`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      return {
        latency: data.latency,
        status: (data.status || 'Connected') as MCPServer['status'],
        detail: data.detail,
        message: data.message,
      };
    }
  } catch {}
  return { latency: '—', status: 'Disconnected', detail: 'Backend unreachable' };
}

export async function dispatchNotification(
  channel: string,
  recipient: string,
  message: string
): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetch(`${API_BASE}/communication/dispatch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel, recipient, message }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      return { ok: true, message: data.message || `Sent via ${channel} MCP` };
    }
    return { ok: false, message: data.message || `Failed to send via ${channel} MCP` };
  } catch {
    return { ok: false, message: 'Backend unreachable' };
  }
}

export async function executeAgent(agentId: string, projectId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/agents/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent_id: agentId, project_id: projectId })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function aiDecomposeProject(projectId: string): Promise<{ message?: string; project?: Project } | null> {
  try {
    const rawId = projectId.replace(/^proj-/, '');
    const res = await fetch(`${API_BASE}/projects/${rawId}/decompose`, { method: 'POST' });
    if (res.ok) {
      return await res.json();
    }
  } catch {}
  return null;
}