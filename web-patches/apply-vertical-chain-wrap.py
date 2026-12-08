from pathlib import Path
import sys

CSS="#banaGrammarNoteMask .cb-reading .cb-rule-example-kr.cb-example-forms.cb-example-vertical,\n.cb-reading .cb-rule-example-kr.cb-example-forms.cb-example-vertical{\ndisplay:flex!important;flex-direction:column!important;flex-wrap:nowrap!important;align-items:stretch!important;box-sizing:border-box;width:100%!important;max-width:100%!important;min-width:0!important;overflow-x:hidden!important;white-space:normal!important;gap:2px!important\n}\n.cb-reading .cb-example-vertical>.cb-example-base-read,\n.cb-reading .cb-example-vertical>.cb-example-result,\n.cb-reading .cb-example-vertical>.cb-change-step-read{\nbox-sizing:border-box;width:auto!important;min-width:0!important;max-width:100%!important;white-space:pre-wrap!important;overflow-wrap:anywhere!important;word-break:normal!important\n}\n.cb-reading .cb-example-vertical>.cb-example-result{display:flex!important;flex-wrap:wrap!important}\n.cb-reading .cb-example-vertical .cb-example-result>span,\n.cb-reading .cb-example-vertical .cb-change-step-read>div{\nmin-width:0!important;max-width:100%!important;white-space:pre-wrap!important;overflow-wrap:anywhere!important;word-break:normal!important\n}\n.cb-reading .cb-example-vertical>.cb-example-down{display:block!important;flex:none!important;align-self:flex-start!important;margin:0 0 0 4px!important}\n"
def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8')
 if 'bana-vertical-chain-wrap-style' in s:return
 s=s.replace('</head>','<style id="bana-vertical-chain-wrap-style">'+CSS+'</style>\n</head>',1)
 p.write_bytes(s.encode('utf-8'))
if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
