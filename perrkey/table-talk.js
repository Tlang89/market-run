/* Dialogue has its own sequence, never calls the poker engine's random source. */
(function(root){
'use strict';
let cursor=Object.create(null);function pick(key,lines){let i=cursor[key]||0;cursor[key]=i+1;return lines[i%lines.length]}
const dialogue={
texas:{q:'You from Texas?',lines:['Born and raised. That’s why we’re playing Hold’em.','West Texas. Long drives and longer nights.','Yeah. I miss the heat more than the hometown gossip.','Sure am. You been down that way?','Texas is where I learned to keep a straight face.']},
stakes:{q:'What’s a thousand to you?',lines:['A seat at my table. Five grand gets my attention.','Depends how long it took you to make it.','A thousand’s still a thousand. Play it your way.','I’ve seen bigger pots and worse decisions.','Not worth getting sentimental over the chips.']},
jesse:{q:'You and Jesse still talking?',lines:['Some days. You know Jesse.','He likes his pinball. I like my cards.','We go way back. Leave it at that.','Ask Jesse what he thinks. Then ask me again.']},
hustle:{q:'How’s business?',lines:['Same as always. The street’s moving. I keep my eyes open.','Some days pay for the rest.','Busy enough. Quiet’s fine with me tonight.','You learn a lot listening instead of talking.','Things change. I keep my own counsel.']}
};
function talk(topic){const d=dialogue[topic]||dialogue.hustle;return ['You: “'+d.q+'”','Perrkey: “'+pick('topic:'+topic,d.lines)+'”']}
const stages=[
 [['Perrkey','All right.'],['Perrkey','Let’s see how this goes.'],['Perrkey','You look comfortable enough.'],['Perrkey','(Quiet chuckle.)'],['Perrkey','Take your time.']],
 [['Perrkey','Huh.'],['Perrkey','Well, that changed things.'],['Perrkey','Could’ve been worse.'],['Perrkey','(She exhales.)'],['Perrkey','Okay.']],
 [['Perrkey','There it is.'],['Perrkey','Interesting.'],['Perrkey','(A small sigh.)'],['Perrkey','Didn’t see that coming.'],['Perrkey','Mm.']],
 [['Perrkey','That’s it, then.'],['Perrkey','(She leans back.)'],['Perrkey','No more surprises from the deck.'],['Perrkey','All right. Your call.'],['Perrkey','Let’s finish it.']]
];
const results={
 win:[['Perrkey','Nice hand.'],['Perrkey','(She chuckles.) Fair enough.'],['Perrkey','You got me.'],['Perrkey','Keep it. You won it.']],
 loss:[['Perrkey','I’ll take that.'],['Perrkey','(A quiet laugh.) Not bad.'],['Perrkey','That one’s mine.'],['Perrkey','Another?']],
 fold:[['Perrkey','No shame in that.'],['Perrkey','(She taps the felt.) All right.'],['Perrkey','Fair enough.']],
 herfold:[['Perrkey','I’m out.'],['Perrkey','Not this one.'],['Perrkey','(She exhales.) Take it.']],
 split:[['Perrkey','(She laughs.) Figures.'],['Perrkey','Even money.']]
};
function stage(i,hand){if(i===0&&hand>1&&hand%7===0)return ['Dealer','Would you like a drink?'];return pick('stage:'+i,stages[i]||stages[0])}
function result(r){const key=r.winner===-1?'split':r.reason==='fold'?(r.winner===0?'herfold':'fold'):(r.winner===0?'win':'loss');return pick('result:'+key,results[key])}
function format([speaker,line]){return speaker+': '+(line.startsWith('(')&&line.endsWith(')')?line:'“'+line+'”')}
function reply(text,table){const words=text.toLowerCase();let key='general',lines=['Mm. Go on.','I hear you.','Depends on the day.','(She glances over.) What else?','Maybe.'];if(/jesse|cake jaw|pinball/.test(words)){key='jesse';lines=dialogue.jesse.lines}else if(/texas|home|grew up/.test(words)){key='texas';lines=dialogue.texas.lines}else if(/drink|whisk|beer|water/.test(words)){key='drink';lines=['Ask the dealer.','Whatever you like.','Water for me right now.']}else if(/bet|money|stake|chips|cash|pot/.test(words)){key='stakes';lines=['Keep your eyes on the pot.','Play the amount you’re comfortable with.','The chips will say enough.']}else if(/cards|hand|poker|flop|river|turn|bluff/.test(words)){key='cards';lines=['I’m not showing you my hand.','You know how the river goes.','Play your cards. I’ll play mine.','(She smiles a little.) We’ll see.']}else if(/hustle|business|work/.test(words)){key='hustle';lines=dialogue.hustle.lines}else if(/hello|hey|hi there|sup/.test(words)){key='hello';lines=['Hey.','You doing all right?','Pull up a chair.']}else if(/thanks|thank you/.test(words)){key='thanks';lines=['Sure.','Anytime.','Don’t mention it.']}else if(/goodbye|see you|later/.test(words)){key='bye';lines=['See you around.','All right.','Take care.']};return ['You: “'+text+'”','Perrkey: “'+pick('free:'+key,lines)+'”']}
root.TableTalk={talk,stage,result,format,reply};
})(typeof window==='undefined'?globalThis:window);
