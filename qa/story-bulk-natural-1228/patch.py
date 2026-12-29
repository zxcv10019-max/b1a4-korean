from pathlib import Path
import sys
base=Path(__file__).parent
src=(base/'helper.js').read_text().replace('__SCENES__',(base/'scenes.json').read_text())
for f in sys.argv[1:]:
 p=Path(f);s=p.read_text()
 def rep(a,b):
  global s
  assert s.count(a)==1,(p,a[:100],s.count(a))
  s=s.replace(a,b)
 # Only historic exact spelling aliases required by the documented corrections.
 rep("['필리필','菲律賓','필리핀','菲律賓']];","['필리필','菲律賓','필리핀','菲律賓'],['외항아머니','外婆','외할머니','外婆'],['얀산','陽傘','양산','陽傘'],['볼팬','原子筆','볼펜','原子筆'],['엘리베리터','電梯','엘리베이터','電梯'],['은전기가','司機','운전기사','司機']];")
 rep("async function createReview(id,record,rows,{onlyMissing=false,localOnly=false,initial=false,previousOverride=null}={}){",src+"\nasync function createReview(id,record,rows,{onlyMissing=false,localOnly=false,initial=false,previousOverride=null}={}){")
 rep("let story=coherentHome1227(targets,phase,previous,wide?4:3,reviewVariant);","let story=coherentHome1227(targets,phase,previous,wide?4:3,reviewVariant),authoredError=null;\n if(!story&&!initial&&previousOverride)try{story=authoredStory1228(record,rows,targets,phase,previous,wide,reviewVariant);}catch(e){authoredError=e;}")
 rep("throw Object.assign(Error('這組目前缺少可核對的完整新情境，未用固定例句冒充故事。'),{code:'STORY_REVIEW_NATURAL_CONTEXT'});","throw authoredError||Object.assign(Error('這組目前缺少可核對的完整新情境，未用固定例句冒充故事。'),{code:'STORY_REVIEW_NATURAL_CONTEXT'});")
 rep("controls.replaceChildren(button('再檢查並只補剩餘故事',run,'bws-btn primary'),button('每日歷史故事'", "controls.replaceChildren(button('一鍵重產舊故事',()=>openStoryRegen1228(trigger),'bws-btn primary'),button('再檢查並只補剩餘故事',run,'bws-btn'),button('每日歷史故事'")
 # Also offer the distinct one-click replacement from both saved-story entry points.
 rep("b.append(button('一鍵產生全部故事',e=>openBulk(e.currentTarget),'bws-btn primary'));\n const rows=visibleStoryRows1227", "b.append(button('一鍵重產舊故事',e=>openStoryRegen1228(e.currentTarget),'bws-btn primary'),button('一鍵產生全部故事',e=>openBulk(e.currentTarget),'bws-btn'));\n const rows=visibleStoryRows1227")
 p.write_text(s)
