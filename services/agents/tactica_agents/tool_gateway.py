"""Default-deny runtime ToolGateway enforcing config/tools.yaml ∩ config/roles.yaml."""
from __future__ import annotations

import os
from datetime import date
from pathlib import Path
from typing import Any
import yaml


class PolicyDeniedError(PermissionError):
    status_code: int = 403
    code: str = "TOOL_POLICY_DENIED"

    def __init__(self, message: str, code: str = "TOOL_POLICY_DENIED", status_code: int = 403):
        super().__init__(message)
        self.code = code
        self.status_code = status_code


class MedicalFeatureDisabledError(PolicyDeniedError):
    def __init__(self, message: str = "Medical agents and tools are disabled (FEATURE_MEDICAL=false)."):
        super().__init__(message, code="FEATURE_MEDICAL_DISABLED", status_code=403)


class MinorProtectionError(PolicyDeniedError):
    def __init__(self, message: str = "FIFA RSTP Art. 19: U16 minor profiling requires verified guardian consent."):
        super().__init__(message, code="FIFA_ART19_MINOR_BLOCKED", status_code=403)


MEDICAL_AGENTS = {"club_doctor", "head_of_sports_science", "physiotherapist"}
MEDICAL_TOOLS = {"get_injury_history"}
LOAN_ALLOWED_RIGHTS = {"licensed_feed", "open_dataset", "club_camera", "host_club_loan_share"}
VALID_RIGHTS_TYPES = {"club_camera", "user_owned", "licensed_feed", "open_dataset", "host_club_loan_share", "youtube_demo"}


class ToolGateway:
    def __init__(
        self,
        roles_path: str | Path = "config/roles.yaml",
        tools_path: str | Path = "config/tools.yaml",
        feature_medical: bool | None = None,
        mvp_enable_pa_web_search: bool | None = None,
    ):
        self.roles_cfg = yaml.safe_load(Path(roles_path).read_text())
        self.tools_cfg = yaml.safe_load(Path(tools_path).read_text())
        self.feature_medical = (
            feature_medical
            if feature_medical is not None
            else os.getenv("FEATURE_MEDICAL", "false").lower() == "true"
        )
        self.mvp_enable_pa_web_search = (
            mvp_enable_pa_web_search
            if mvp_enable_pa_web_search is not None
            else os.getenv("MVP_ENABLE_PA_WEB_SEARCH", "false").lower() == "true"
        )

        self.roles_by_id: dict[str, dict[str, Any]] = {}
        agents_raw = self.roles_cfg.get("agents") or self.roles_cfg.get("roles") or []
        if isinstance(agents_raw, dict):
            for k, v in agents_raw.items():
                self.roles_by_id[k] = v
        else:
            for item in agents_raw:
                self.roles_by_id[item["id"]] = item

        self.tools_by_id: dict[str, dict[str, Any]] = {}
        tools_raw = self.tools_cfg.get("tools") or []
        if isinstance(tools_raw, dict):
            for k, v in tools_raw.items():
                self.tools_by_id[k] = v
        else:
            for item in tools_raw:
                self.tools_by_id[item["name"] if "name" in item else item["id"]] = item

    def allowed_tools_for_agent(self, agent_id: str) -> set[str]:
        if agent_id in MEDICAL_AGENTS and not self.feature_medical:
            raise MedicalFeatureDisabledError(
                f"Agent '{agent_id}' is blocked while FEATURE_MEDICAL=false (GDPR Art. 9 compliance gate)."
            )
        role = self.roles_by_id.get(agent_id)
        if not role:
            raise PolicyDeniedError(f"Unknown agent_id '{agent_id}'", code="UNKNOWN_AGENT")

        role_tools = set(role.get("tools", []))
        intersected: set[str] = set()
        for tname in role_tools:
            tdef = self.tools_by_id.get(tname)
            if not tdef:
                continue
            allowed_agents = set(tdef.get("allowed_agents", []))
            if agent_id in allowed_agents:
                if tname in MEDICAL_TOOLS and not self.feature_medical:
                    continue
                if agent_id == "performance_analyst" and tname == "web_search" and not self.mvp_enable_pa_web_search:
                    continue
                intersected.add(tname)
        return intersected

    def authorize_tool_call(self, agent_id: str, tool_name: str, org_id: str, payload: dict[str, Any] | None = None) -> dict[str, Any]:
        payload = payload or {}
        if not org_id or not org_id.strip():
            raise PolicyDeniedError("Missing tenant org_id context", code="MISSING_TENANT_ORG")

        if agent_id in MEDICAL_AGENTS and not self.feature_medical:
            raise MedicalFeatureDisabledError(f"Agent '{agent_id}' cannot execute while FEATURE_MEDICAL=false.")

        if tool_name in MEDICAL_TOOLS and not self.feature_medical:
            raise MedicalFeatureDisabledError(f"Tool '{tool_name}' is fail-closed while FEATURE_MEDICAL=false.")

        if agent_id == "performance_analyst" and tool_name == "web_search" and not self.mvp_enable_pa_web_search:
            raise PolicyDeniedError(
                "performance_analyst.web_search is disabled in MVP (MVP_ENABLE_PA_WEB_SEARCH=false).",
                code="PA_WEB_SEARCH_DISABLED_MVP",
            )

        allowed = self.allowed_tools_for_agent(agent_id)
        if tool_name not in allowed:
            raise PolicyDeniedError(
                f"Default-deny violation: agent '{agent_id}' is not authorized to invoke tool '{tool_name}'.",
                code="DEFAULT_DENY_TOOL_BLOCKED",
            )

        if tool_name in ("find_similar_players", "get_player_profile", "get_transfer_value", "compare_players", "get_player_metrics") and agent_id in (
            "chief_scout",
            "scout",
            "loan_manager",
        ):
            self.enforce_minor_protection(payload)

        if agent_id == "loan_manager" and tool_name == "search_clips":
            self.enforce_loan_clip_scope(org_id=org_id, clip_meta=payload)

        return {"authorized": True, "agent_id": agent_id, "tool": tool_name, "org_id": org_id}

    @staticmethod
    def enforce_minor_protection(player_ctx: dict[str, Any]) -> None:
        age = player_ctx.get("age")
        dob_str = player_ctx.get("dob")
        if age is None and dob_str:
            try:
                dob = date.fromisoformat(str(dob_str))
                today = date.today()
                age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
            except ValueError:
                age = None
        if age is not None and float(age) < 16.0:
            if not player_ctx.get("guardian_consent_verified", False):
                raise MinorProtectionError(
                    f"Blocked scouting/profiling of U16 minor (age={age}) without verified guardian consent (FIFA RSTP Art. 19)."
                )

    @staticmethod
    def enforce_loan_clip_scope(org_id: str, clip_meta: dict[str, Any]) -> None:
        source_type = clip_meta.get("rights_source_type")
        if source_type == "youtube_demo":
            raise PolicyDeniedError(
                "loan_manager.search_clips strictly forbids youtube_demo assets.",
                code="LOAN_CLIP_YOUTUBE_DENIED",
            )
        if source_type not in LOAN_ALLOWED_RIGHTS:
            raise PolicyDeniedError(
                f"loan_manager.search_clips rejected unsupported rights_source_type='{source_type}'.",
                code="LOAN_CLIP_RIGHTS_DENIED",
            )
        clip_org = clip_meta.get("org_id")
        active_link = bool(clip_meta.get("active_loan_link", False))
        if clip_org != org_id and not (source_type == "host_club_loan_share" and active_link):
            raise PolicyDeniedError(
                "Cross-tenant clip denied: no active host_club_loan_share link.",
                code="LOAN_CLIP_CROSS_TENANT_DENIED",
            )
        if not active_link:
            raise PolicyDeniedError(
                "loan_manager.search_clips requires an active loan link.",
                code="LOAN_CLIP_INACTIVE_LINK",
            )

    @staticmethod
    def enforce_rights_attestation(attestation: dict[str, Any] | None) -> dict[str, Any]:
        if not attestation:
            raise PolicyDeniedError(
                "Upload blocked: signed rights_attestation is mandatory before issuing presigned URL.",
                code="MISSING_RIGHTS_ATTESTATION",
                status_code=400,
            )
        source_type = attestation.get("source_type")
        if source_type not in VALID_RIGHTS_TYPES:
            raise PolicyDeniedError(
                f"Invalid rights source_type='{source_type}'.",
                code="INVALID_RIGHTS_SOURCE",
                status_code=400,
            )
        if not attestation.get("attested", False):
            raise PolicyDeniedError(
                "User must explicitly attest media usage rights.",
                code="RIGHTS_NOT_ATTESTED",
                status_code=400,
            )
        confidence_cap = 0.62 if source_type == "youtube_demo" else 1.0
        optical_tracking_allowed = source_type != "youtube_demo"
        return {
            "valid": True,
            "source_type": source_type,
            "confidence_cap": confidence_cap,
            "optical_tracking_allowed": optical_tracking_allowed,
        }
