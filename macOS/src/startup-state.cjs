function rememberConnection(runtime){return runtime.status==='connected';}
function shouldResume(state){return state.resumeConnection===true&&state.nodes.some(n=>n.id===state.selected);}
function shouldShow(state,smoke=false){return smoke||state.settings.silentStart!==true;}
module.exports={rememberConnection,shouldResume,shouldShow};
