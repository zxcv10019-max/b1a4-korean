from pathlib import Path
import sys
for name in sys.argv[1:]:
 f=Path(name);s=f.read_text()
 a=""" const known=new Set([...learned].map(term));
 if(remote&&!remote.rows.some(([ko])=>known.has(term(ko))))return {kind:'receive',record:remote};"""
 b=""" // BANA_TOPIK_RESERVED_REMOTE_DEDUPE: only reassign an unanswered cloud draw.
 if(remote&&!remote.rows.some(([ko])=>blocked.has(term(ko))))return {kind:'receive',record:remote};"""
 assert s.count(a)==1
 f.write_text(s.replace(a,b))
