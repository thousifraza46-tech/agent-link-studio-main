# Agent Orchestrator

Complete orchestration system for managing multiple AI agents with automatic task routing.

## Features

### Core Capabilities
- **Multi-Agent Management**: Register, unregister, and monitor multiple agents
- **Intelligent Task Routing**: Automatically route tasks to the most suitable agent
- **Agent Types**: Reception, Policy, Customer Service, Sales, Support, HR, Finance, Custom
- **Task History**: Track all task executions and agent performance
- **Status Monitoring**: Real-time agent status and orchestrator metrics
- **Routing Rules**: Define custom routing rules for specific task types

### Pre-configured Agents

#### 1. Reception Agent
- **Capabilities**:
  - Visitor check-in
  - Meeting scheduling
  - Information extraction
  - Voice interaction
  - Greeting and assistance

#### 2. Policy Agent
- **Capabilities**:
  - Document upload
  - Document query
  - Policy analysis
  - Compliance checking
  - Document comparison

## API Endpoints

### Orchestrator Status
```http
GET /api/orchestrator/status
```
Get orchestrator status, total agents, and statistics.

**Response:**
```json
{
  "total_agents": 2,
  "available_agents": 2,
  "agents_by_type": {
    "reception": 1,
    "policy": 1
  },
  "total_tasks_processed": 15,
  "agents": [...]
}
```

### List All Agents
```http
GET /api/orchestrator/agents
```
Get information about all registered agents.

### Get Agent Info
```http
GET /api/orchestrator/agents/{agent_id}
```
Get detailed information about a specific agent.

### Get Agents by Type
```http
GET /api/orchestrator/agents/type/{agent_type}
```
Get all agents of a specific type (reception, policy, etc.).

### Get Available Agents
```http
GET /api/orchestrator/agents/available
```
Get all idle (available) agents.

### Route Task
```http
POST /api/orchestrator/task
```
Route a task to an appropriate agent.

**Request Body:**
```json
{
  "task_type": "visitor_checkin",
  "data": {
    "name": "John Doe",
    "company": "Acme Corp",
    "email": "john@acme.com",
    "purpose": "Meeting with CEO"
  },
  "agent_id": "reception_001",  // Optional: specify agent
  "context": {
    "priority": "high"
  }
}
```

**Response:**
```json
{
  "success": true,
  "agent_id": "reception_001",
  "agent_name": "Reception Agent",
  "task_type": "visitor_checkin",
  "visitor_info": {...},
  "timestamp": "2025-11-30T10:30:00"
}
```

### Register Agent
```http
POST /api/orchestrator/agents/register
```
Register a new agent.

**Request Body:**
```json
{
  "agent_type": "customer_service",
  "agent_id": "cs_001",
  "name": "Customer Service Agent",
  "description": "Handles customer inquiries and support",
  "capabilities": [
    "customer_inquiry",
    "ticket_creation",
    "issue_resolution"
  ],
  "config": {
    "max_concurrent_tasks": 10
  }
}
```

### Unregister Agent
```http
DELETE /api/orchestrator/agents/{agent_id}
```
Unregister an agent.

### Add Routing Rule
```http
POST /api/orchestrator/routing/add
```
Add a routing rule for automatic task routing.

**Request Body:**
```json
{
  "task_type": "customer_inquiry",
  "agent_id": "cs_001"
}
```

### Get Routing Rules
```http
GET /api/orchestrator/routing/rules
```
Get all configured routing rules.

### Task History
```http
GET /api/orchestrator/tasks/history?limit=10&agent_id=reception_001
```
Get task execution history.

**Query Parameters:**
- `limit` (optional): Maximum number of tasks to return
- `agent_id` (optional): Filter by specific agent

### Task Statistics
```http
GET /api/orchestrator/tasks/stats
```
Get task execution statistics.

**Response:**
```json
{
  "total_tasks": 150,
  "successful_tasks": 145,
  "failed_tasks": 5,
  "success_rate": 96.67,
  "tasks_by_agent": {
    "reception_001": 80,
    "policy_001": 70
  },
  "tasks_by_type": {
    "visitor_checkin": 50,
    "document_query": 40,
    "meeting_scheduling": 30,
    "policy_analysis": 30
  }
}
```

## Specialized Endpoints

### Reception Agent

#### Visitor Check-in
```http
POST /api/orchestrator/reception/checkin
```
**Request Body:**
```json
{
  "name": "Jane Smith",
  "company": "Tech Solutions",
  "email": "jane@techsolutions.com",
  "phone": "555-1234",
  "meetingWith": "John Manager",
  "purpose": "Product demo"
}
```

#### Schedule Meeting
```http
POST /api/orchestrator/reception/schedule
```
**Request Body:**
```json
{
  "visitor_name": "Jane Smith",
  "employee_name": "John Manager",
  "meeting_time": "2025-12-01T14:00:00",
  "duration": "60",
  "purpose": "Product demo"
}
```

### Policy Agent

#### Query Policy
```http
POST /api/orchestrator/policy/query
```
**Request Body:**
```json
{
  "query": "What is the remote work policy?"
}
```

#### Analyze Policy
```http
POST /api/orchestrator/policy/analyze
```
**Request Body:**
```json
{
  "document_id": "doc_123",
  "analysis_type": "compliance"
}
```

## Usage Examples

### Python Example
```python
import requests

BASE_URL = "http://localhost:8000/api/orchestrator"

# 1. Check orchestrator status
response = requests.get(f"{BASE_URL}/status")
print(response.json())

# 2. Route a visitor check-in task
task_data = {
    "task_type": "visitor_checkin",
    "data": {
        "name": "John Doe",
        "company": "Acme Corp",
        "email": "john@acme.com",
        "purpose": "Meeting"
    }
}
response = requests.post(f"{BASE_URL}/task", json=task_data)
print(response.json())

# 3. Register a new custom agent
new_agent = {
    "agent_type": "sales",
    "agent_id": "sales_001",
    "name": "Sales Agent",
    "description": "Handles sales inquiries",
    "capabilities": ["lead_qualification", "quote_generation"],
    "config": {"max_concurrent_tasks": 5}
}
response = requests.post(f"{BASE_URL}/agents/register", json=new_agent)
print(response.json())

# 4. Add routing rule
routing_rule = {
    "task_type": "lead_qualification",
    "agent_id": "sales_001"
}
response = requests.post(f"{BASE_URL}/routing/add", json=routing_rule)
print(response.json())

# 5. Get task statistics
response = requests.get(f"{BASE_URL}/tasks/stats")
print(response.json())
```

### JavaScript/React Example
```javascript
const BASE_URL = 'http://localhost:8000/api/orchestrator';

// Check orchestrator status
const getStatus = async () => {
  const response = await fetch(`${BASE_URL}/status`);
  const data = await response.json();
  console.log(data);
};

// Route a task
const routeTask = async () => {
  const response = await fetch(`${BASE_URL}/task`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      task_type: 'visitor_checkin',
      data: {
        name: 'John Doe',
        company: 'Acme Corp',
        email: 'john@acme.com'
      }
    })
  });
  const result = await response.json();
  console.log(result);
};

// Register new agent
const registerAgent = async () => {
  const response = await fetch(`${BASE_URL}/agents/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agent_type: 'hr',
      agent_id: 'hr_001',
      name: 'HR Agent',
      description: 'Handles HR requests',
      capabilities: ['onboarding', 'benefits', 'policies'],
      config: { max_concurrent_tasks: 8 }
    })
  });
  const result = await response.json();
  console.log(result);
};
```

## Creating Custom Agents

### 1. Define Custom Agent Class
```python
from orchestrator import Agent, AgentType

class CustomAgent(Agent):
    def __init__(self, agent_id: str, config: Optional[Dict[str, Any]] = None):
        super().__init__(
            agent_id=agent_id,
            agent_type=AgentType.CUSTOM,
            name="Custom Agent Name",
            description="Custom agent description",
            capabilities=["capability1", "capability2"],
            config=config
        )
    
    def process_task(self, task: Dict[str, Any]) -> Dict[str, Any]:
        # Custom task processing logic
        task_type = task.get("task_type")
        data = task.get("data", {})
        
        # Process based on task type
        if task_type == "capability1":
            result = self._handle_capability1(data)
        else:
            result = super().process_task(task)
        
        return result
```

### 2. Register via API
```python
import requests

new_agent = {
    "agent_type": "custom",
    "agent_id": "custom_001",
    "name": "My Custom Agent",
    "description": "Does custom things",
    "capabilities": ["custom_task_1", "custom_task_2"],
    "config": {"setting1": "value1"}
}

response = requests.post(
    "http://localhost:8000/api/orchestrator/agents/register",
    json=new_agent
)
```

## Architecture

```
┌─────────────────────────────────────────┐
│        Agent Orchestrator               │
│  ┌───────────────────────────────────┐  │
│  │   Task Router                     │  │
│  │   - Routing Rules                 │  │
│  │   - Agent Selection               │  │
│  │   - Load Balancing                │  │
│  └───────────────────────────────────┘  │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │   Agent Registry                  │  │
│  │   - Reception Agent               │  │
│  │   - Policy Agent                  │  │
│  │   - Custom Agents                 │  │
│  └───────────────────────────────────┘  │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │   Task History & Analytics        │  │
│  │   - Execution Logs                │  │
│  │   - Performance Metrics           │  │
│  │   - Agent Statistics              │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

## Benefits

1. **Scalability**: Easily add new agents without modifying existing code
2. **Flexibility**: Support for any agent type and capability
3. **Monitoring**: Track agent performance and task execution
4. **Automatic Routing**: Intelligent task distribution based on capabilities
5. **Load Balancing**: Distribute tasks to least busy agents
6. **Extensibility**: Simple API for adding custom agents

## Future Agent Ideas

- **HR Agent**: Employee onboarding, benefits, leave requests
- **Sales Agent**: Lead qualification, quote generation, CRM integration
- **Customer Service Agent**: Ticket creation, issue resolution, FAQ
- **Support Agent**: Technical support, troubleshooting, escalation
- **Finance Agent**: Invoice processing, expense approval, reporting
- **Marketing Agent**: Campaign management, content generation, analytics
- **IT Agent**: System monitoring, access requests, ticket management
