export const builderFilter={
 category:{active:true},
 OR:[{isPublished:true},{id:{startsWith:'tpcb-cab-'},category:{name:'Case'},specifications:{some:{key:'builderPreview',value:'true'}}}]
};
