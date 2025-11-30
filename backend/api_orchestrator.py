"""
FastAPI endpoints for Agent Orchestrator
"""
from fastapi import APIRouter, HTTPException, Body
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field
from orchestrator import (
    orchestrator,
    Agent,
    AgentType,
    AgentStatus,
    ReceptionAgent,
    PolicyAgent
)

router = APIRouter(prefix="/api/orchestrator", tags=["orchestrator"])


# Pydantic models
class TaskRequest(BaseModel):
    task_type: str = Field(..., description="Type of task to execute")
    data: Dict[str, Any] = Field(default_factory=dict, description="Task data")
    agent_id: Optional[str] = Field(None, description="Specific agent ID (optional)")
    context: Optional[Dict[str, Any]] = Field(None, description="Additional context")


class AgentRegistration(BaseModel):
    agent_type: str = Field(..., description="Type of agent (reception, policy, custom, etc.)")
    agent_id: str = Field(..., description="Unique agent ID")
    name: str = Field(..., description="Agent name")
    description: str = Field(..., description="Agent description")
    capabilities: List[str] = Field(..., description="List of agent capabilities")
    config: Optional[Dict[str, Any]] = Field(None, description="Agent configuration")


class RoutingRule(BaseModel):
    task_type: str = Field(..., description="Task type")
    agent_id: str = Field(..., description="Agent ID to route to")


# Endpoints
@router.get("/status")
async def get_orchestrator_status():
    """Get orchestrator status and all registered agents"""
    return orchestrator.get_orchestrator_status()


@router.get("/agents")
async def get_all_agents():
    """Get information about all registered agents"""
    agents = [agent.get_info() for agent in orchestrator.agents.values()]
    return {
        "total": len(agents),
        "agents": agents
    }


@router.get("/agents/{agent_id}")
async def get_agent_info(agent_id: str):
    """Get information about a specific agent"""
    agent = orchestrator.get_agent(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail=f"Agent not found: {agent_id}")
    return agent.get_info()


@router.get("/agents/type/{agent_type}")
async def get_agents_by_type(agent_type: str):
    """Get all agents of a specific type"""
    try:
        agent_type_enum = AgentType(agent_type.lower())
        agents = orchestrator.get_agents_by_type(agent_type_enum)
        return {
            "agent_type": agent_type,
            "count": len(agents),
            "agents": [agent.get_info() for agent in agents]
        }
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid agent type. Valid types: {[t.value for t in AgentType]}"
        )


@router.get("/agents/available")
async def get_available_agents():
    """Get all available (idle) agents"""
    agents = orchestrator.get_available_agents()
    return {
        "count": len(agents),
        "agents": [agent.get_info() for agent in agents]
    }


@router.post("/task")
async def route_task(task_request: TaskRequest):
    """Route a task to an appropriate agent"""
    result = orchestrator.route_task(
        task_type=task_request.task_type,
        data=task_request.data,
        agent_id=task_request.agent_id,
        context=task_request.context
    )
    
    if not result.get("success", False):
        raise HTTPException(status_code=400, detail=result.get("error", "Task execution failed"))
    
    return result


@router.post("/agents/register")
async def register_agent(registration: AgentRegistration):
    """Register a new agent"""
    try:
        # Determine agent type and create instance
        agent_type_str = registration.agent_type.lower()
        
        if agent_type_str == "reception":
            agent = ReceptionAgent(
                agent_id=registration.agent_id,
                config=registration.config
            )
        elif agent_type_str == "policy":
            agent = PolicyAgent(
                agent_id=registration.agent_id,
                config=registration.config
            )
        else:
            # Create generic agent for custom types
            try:
                agent_type = AgentType(agent_type_str)
            except ValueError:
                agent_type = AgentType.CUSTOM
            
            agent = Agent(
                agent_id=registration.agent_id,
                agent_type=agent_type,
                name=registration.name,
                description=registration.description,
                capabilities=registration.capabilities,
                config=registration.config
            )
        
        success = orchestrator.register_agent(agent)
        
        if success:
            return {
                "success": True,
                "message": f"Agent {registration.name} registered successfully",
                "agent": agent.get_info()
            }
        else:
            raise HTTPException(status_code=500, detail="Failed to register agent")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/agents/{agent_id}")
async def unregister_agent(agent_id: str):
    """Unregister an agent"""
    success = orchestrator.unregister_agent(agent_id)
    
    if success:
        return {
            "success": True,
            "message": f"Agent {agent_id} unregistered successfully"
        }
    else:
        raise HTTPException(status_code=404, detail=f"Agent not found: {agent_id}")


@router.post("/routing/add")
async def add_routing_rule(rule: RoutingRule):
    """Add a routing rule"""
    # Check if agent exists
    agent = orchestrator.get_agent(rule.agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail=f"Agent not found: {rule.agent_id}")
    
    orchestrator.add_routing_rule(rule.task_type, rule.agent_id)
    
    return {
        "success": True,
        "message": f"Routing rule added: {rule.task_type} -> {rule.agent_id}"
    }


@router.get("/routing/rules")
async def get_routing_rules():
    """Get all routing rules"""
    return {
        "rules": orchestrator.routing_rules
    }


@router.get("/tasks/history")
async def get_task_history(
    limit: Optional[int] = None,
    agent_id: Optional[str] = None
):
    """Get task execution history"""
    history = orchestrator.get_task_history(limit=limit, agent_id=agent_id)
    return {
        "count": len(history),
        "history": history
    }


@router.get("/tasks/stats")
async def get_task_stats():
    """Get task statistics"""
    history = orchestrator.task_history
    
    # Calculate stats
    total_tasks = len(history)
    successful_tasks = sum(1 for h in history if h["result"].get("success", False))
    failed_tasks = total_tasks - successful_tasks
    
    # Tasks by agent
    tasks_by_agent = {}
    for h in history:
        agent_id = h["agent_id"]
        tasks_by_agent[agent_id] = tasks_by_agent.get(agent_id, 0) + 1
    
    # Tasks by type
    tasks_by_type = {}
    for h in history:
        task_type = h["task"]["task_type"]
        tasks_by_type[task_type] = tasks_by_type.get(task_type, 0) + 1
    
    return {
        "total_tasks": total_tasks,
        "successful_tasks": successful_tasks,
        "failed_tasks": failed_tasks,
        "success_rate": (successful_tasks / total_tasks * 100) if total_tasks > 0 else 0,
        "tasks_by_agent": tasks_by_agent,
        "tasks_by_type": tasks_by_type
    }


# Reception Agent specific endpoints
@router.post("/reception/checkin")
async def visitor_checkin(visitor_data: Dict[str, Any] = Body(...)):
    """Process visitor check-in through reception agent"""
    return await route_task(TaskRequest(
        task_type="visitor_checkin",
        data=visitor_data
    ))


@router.post("/reception/schedule")
async def schedule_meeting(meeting_data: Dict[str, Any] = Body(...)):
    """Schedule a meeting through reception agent"""
    return await route_task(TaskRequest(
        task_type="meeting_scheduling",
        data=meeting_data
    ))


# Policy Agent specific endpoints
@router.post("/policy/index")
async def index_website(website_data: Dict[str, Any] = Body(...)):
    """Index a website for policy information"""
    return await route_task(TaskRequest(
        task_type="index_website",
        data=website_data
    ))


@router.post("/policy/query")
async def query_policy(query_data: Dict[str, Any] = Body(...)):
    """Query policy information from indexed websites"""
    task_type = "web_search" if "query" in query_data and not query_data.get("url") else "website_query"
    return await route_task(TaskRequest(
        task_type=task_type,
        data=query_data
    ))


@router.post("/policy/analyze")
async def analyze_policy(analysis_data: Dict[str, Any] = Body(...)):
    """Analyze policy content from website"""
    return await route_task(TaskRequest(
        task_type="policy_analysis",
        data=analysis_data
    ))


@router.get("/policy/indexed")
async def get_indexed_urls():
    """Get all indexed website URLs"""
    # Find policy agent
    policy_agents = orchestrator.get_agents_by_type(AgentType("policy"))
    if not policy_agents:
        raise HTTPException(status_code=404, detail="No policy agent found")
    
    policy_agent = policy_agents[0]
    indexed = getattr(policy_agent, 'indexed_urls', {})
    
    return {
        "total": len(indexed),
        "urls": [
            {
                "url": url,
                "title": data['metadata'].get('title', ''),
                "word_count": data['word_count'],
                "indexed_at": data['indexed_at']
            }
            for url, data in indexed.items()
        ]
    }


@router.delete("/policy/indexed")
async def clear_indexed_urls():
    """Clear all indexed website URLs"""
    # Find policy agent
    policy_agents = orchestrator.get_agents_by_type(AgentType("policy"))
    if not policy_agents:
        raise HTTPException(status_code=404, detail="No policy agent found")
    
    policy_agent = policy_agents[0]
    count = len(getattr(policy_agent, 'indexed_urls', {}))
    policy_agent.indexed_urls = {}
    
    return {
        "success": True,
        "message": f"Cleared {count} indexed URLs",
        "cleared_count": count
    }
