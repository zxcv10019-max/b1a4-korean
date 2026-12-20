def patch(src):
    before="""    run.feedback={picked,ok,due:run.day+tpSpaceIntervals[ok?Math.min(word.step+1,tpSpaceIntervals.length-1):0]};
    if(ok)run.correct++;else run.wrong++;tpSpaceRender();return true;
  }
  if(act==='tp-space-next'&&tpSpaceRun&&screen==='topik-spacing'&&tpSpaceRun.feedback){
    const r=tpSpaceRun;r.pos++;r.feedback=null;
    r.choices=r.words[r.pos]?muse17WordChoices(r.words[r.pos],r.pool):[];
    tpSpaceRender();return true;
  }"""
    after="""    // BANA_SPACING_CORRECT_ADVANCE_1180
    if(ok){run.correct++;tpSpaceAdvance(run);return true;}
    run.feedback={picked,ok:false,due:run.day+tpSpaceIntervals[0]};
    run.wrong++;tpSpaceRender();return true;
  }
  if(act==='tp-space-next'&&tpSpaceRun&&screen==='topik-spacing'&&tpSpaceRun.feedback){
    tpSpaceAdvance(tpSpaceRun);return true;
  }"""
    anchor='function tpSpaceRender(){'
    assert src.count(anchor)==1 and src.count(before)==1
    return src.replace(before,after).replace(anchor,"""function tpSpaceAdvance(run){
  run.pos++;run.feedback=null;
  run.choices=run.words[run.pos]?muse17WordChoices(run.words[run.pos],run.pool):[];
  tpSpaceRender();
}
"""+anchor)
if __name__=='__main__':
    from pathlib import Path
    import sys
    Path(sys.argv[2]).write_text(patch(Path(sys.argv[1]).read_text()))
