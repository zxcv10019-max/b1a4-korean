from pathlib import Path
import sys

CSS="/* Keep every transformation stage beside its right-pointing arrow. */\n#banaGrammarNoteMask .cb-reading .cb-rule-example-kr.cb-example-forms.cb-chain-inline,\n.cb-reading .cb-rule-example-kr.cb-example-forms.cb-chain-inline{\ndisplay:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:center!important;gap:6px!important;box-sizing:border-box;width:100%!important;max-width:100%!important;min-width:0!important;overflow-x:auto!important;overflow-y:hidden!important;overscroll-behavior-x:contain;white-space:normal!important;padding-bottom:3px!important\n}\n#banaGrammarNoteMask .cb-reading .cb-chain-inline>.cb-chain-node,\n.cb-reading .cb-chain-inline>.cb-chain-node{\nflex:0 0 auto!important;width:auto!important;max-width:none!important;min-width:0!important;display:flex!important;flex-direction:column!important;align-items:flex-start!important\n}\n#banaGrammarNoteMask .cb-reading .cb-chain-inline>.cb-example-right,\n.cb-reading .cb-chain-inline>.cb-example-right{\ndisplay:block!important;flex:0 0 auto!important;width:auto!important;align-self:center!important;margin:0!important;white-space:nowrap!important\n}\n#banaGrammarNoteMask .cb-reading .cb-chain-inline .cb-example-base-read,\n#banaGrammarNoteMask .cb-reading .cb-chain-inline .cb-example-result,\n#banaGrammarNoteMask .cb-reading .cb-chain-inline .cb-change-step-read,\n.cb-reading .cb-chain-inline .cb-example-base-read,\n.cb-reading .cb-chain-inline .cb-example-result,\n.cb-reading .cb-chain-inline .cb-change-step-read{\nwidth:auto!important;max-width:none!important;white-space:pre!important;overflow-wrap:normal!important;word-break:normal!important;flex-wrap:nowrap!important;margin:0!important;padding:0!important\n}\n.cb-reading .cb-chain-inline .cb-example-result>span,.cb-reading .cb-chain-inline .cb-change-step-read>div{white-space:pre!important;overflow-wrap:normal!important;word-break:normal!important}\n"

def apply(path):
 p=Path(path);s=p.read_text(encoding='utf-8')
 if 'bana-horizontal-chain-layout-style' in s:return
 s=s.replace('</head>','<style id="bana-horizontal-chain-layout-style">'+CSS+'</style>\n</head>',1)
 p.write_bytes(s.encode('utf-8'))

if __name__=='__main__':apply(sys.argv[1] if len(sys.argv)>1 else 'index.html')
