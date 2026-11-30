from dataclasses import dataclass, field


@dataclass
class Finding:
    rule_code: str
    severity: int
    explanation: str
    # Values quoted in the explanation, needed to translate it later.
    params: dict[str, str] = field(default_factory=dict)
