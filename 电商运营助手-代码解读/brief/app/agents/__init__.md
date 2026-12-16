# __init__.py

```python
"""商品运营多 Agent 运行时。"""

from app.agents.graph import AgentWorkflowDependencies, build_product_operation_graph

__all__ = ["AgentWorkflowDependencies", "build_product_operation_graph"]
```

包级出口只重导出 `graph.py` 里这两个名字，`__all__` 也把它们定死；外面要拿工作流入口走 `from app.agents import ...` 就行。
