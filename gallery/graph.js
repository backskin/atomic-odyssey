// Голливуд. Один источник графа для раздела и прямого просмотра.
window.renderGraph=function(host){
 const link=document.createElement('a'), frame=document.createElement('iframe');
 link.href='hollywood-passage/#H01';
 link.textContent='Открыть на весь экран';
 frame.src=link.href;
 frame.title='Голливудская пустошь · путь от Филли';
 frame.style.cssText='display:block;width:100%;height:85vh;border:0';
 host.replaceChildren(link,frame);
};
