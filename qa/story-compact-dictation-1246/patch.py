from pathlib import Path
import sys
# The existing single-line input already handles IME, Enter, grading and retry.
# Limit only the new story dictation cards/inputs; other exercises and fonts remain untouched.
marker='</style>\n<script id="bana-story-context-1240-ui">'
css='''
/* BANA_STORY_COMPACT_DICTATION_1246 */
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-card-1245:is([data-practice-type1245="word"],[data-practice-type1245="verb"]){
 min-height:0;padding:22px 18px 16px;gap:10px;
}
:is(#banaStoryFlowDialog,#bwsMask) .bana-step-card-1245:is([data-practice-type1245="word"],[data-practice-type1245="verb"]) input.bsc1240-input{
 box-sizing:border-box;display:block;flex:0 0 auto;min-height:46px!important;height:46px!important;max-height:46px!important;
 width:min(100%,480px)!important;max-width:100%!important;padding:8px 12px!important;line-height:1.5;align-self:flex-start;resize:none;
}
'''
for f in sys.argv[1:]:
 p=Path(f);s=p.read_text();assert s.count(marker)==1,f
 assert 'BANA_STORY_COMPACT_DICTATION_1246' not in s
 p.write_text(s.replace(marker,css+marker,1))
