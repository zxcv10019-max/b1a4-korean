  // Reuse saved vocabulary history without reopening or changing the Fox workbook.
  window.banaTopik17AlreadyLearned = () => {
    const selected=window.banaTopik17BankSources?.()||[];
    const sources=new Set(selected.concat(topikPackFolders().map(({f})=>f)));
    const known=new Set();
    for(const f of sources){
      for(const key of finishedWordKeys(f)){
        try{
          const [term]=JSON.parse(key);
          if(typeof term==='string')known.add(term);
        }catch{}
      }
    }
    return [...known];
  };
