# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0

"""Check proposed role folder structure; no agent or model execution."""
from pathlib import Path
from collections import Counter
import json
ROOT=Path(__file__).resolve().parent.parent
data=json.loads((ROOT/"agents/registry.json").read_text())
assert data["schema"]=="tosl.role-registry.v1"
roles=data["roles"]; ids=[r["id"] for r in roles]
assert len(ids)==64 and len(ids)==len(set(ids))
assert Counter(r["team"] for r in roles)=={"engineering":10,"marketing":10,"sales":9,"advertising":7,"design":9,"product":6,"projects":7,"support":6}
for r in roles:
    assert r["path"]==f"agents/teams/{r['id']}/ROLE.md"
    assert (ROOT/r["path"]).is_file()
    assert r["state"]=="defined_not_running"
    assert set(r["permissions"])=={"network","external_send","host_write","spend","execute_tools"}
    assert all(x is False for x in r["permissions"].values())
assert len(data["pilot"]["active_role_ids"])==4
assert set(data["pilot"]["active_role_ids"])<=set(ids)
assert data["pilot"]["shared_model"] is True
assert data["pilot"]["execution"]=="not_implemented"
print("PASS: 64 inactive role contracts across 8 teams; 4-role proposed pilot. No inference.")
