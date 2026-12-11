import {env} from '@cwc/runtime';
import {getSupportStorage} from '@/lib/support-storage';
export async function GET(){
 const {bucket}=getSupportStorage();const cached=await bucket.get('integrations/youtube-cache.json');const previous=cached?await cached.json<any>():null;
 if(previous&&Date.now()-previous.updated<3600000)return Response.json(previous,{headers:{'Cache-Control':'public, max-age=300'}});
 const key=(env as any).YOUTUBE_API_KEY;if(!key)return Response.json({videos:previous?.videos||[],status:'YouTube automatic updates are not configured.'});
 try{
  const api=async(path:string,params:Record<string,string>)=>{const r=await fetch('https://www.googleapis.com/youtube/v3/'+path+'?'+new URLSearchParams({...params,key}),{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('YouTube request failed');return await r.json() as any};
  const channel=await api('channels',{part:'contentDetails',forHandle:'@cwcprinters'});const playlist=channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;if(!playlist)throw Error('Channel unavailable');
  const videos:any[]=[];let pageToken='';let pages=0;
  do{const data=await api('playlistItems',{part:'snippet',playlistId:playlist,maxResults:'50',...(pageToken?{pageToken}:{})});for(const item of data.items||[]){const s=item.snippet;if(s?.resourceId?.videoId&&s.title!=='Private video'&&s.title!=='Deleted video')videos.push({id:s.resourceId.videoId,title:s.title,url:'https://www.youtube.com/watch?v='+s.resourceId.videoId})}pageToken=data.nextPageToken||'';pages++}while(pageToken&&pages<20);
  // ponytail: up to 1,000 uploads per refresh; add cursor-based background sync for larger channels.
  const result={videos,updated:Date.now(),status:pageToken?'Latest 1,000 uploads synced.':'Channel synced'};await bucket.put('integrations/youtube-cache.json',JSON.stringify(result));return Response.json(result,{headers:{'Cache-Control':'public, max-age=300'}});
 }catch{return Response.json({videos:previous?.videos||[],status:'YouTube update failed; saved videos remain available.'})}
}
