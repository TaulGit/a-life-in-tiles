import sharp from 'sharp'
import {execFileSync} from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {mkdirSync} from 'node:fs'
for(const path of ['media','assets'])mkdirSync(path,{recursive:true})
// Export the original paintings to the dimensions the store and runtime need.
await sharp('art/cover.png').resize(1600,900).jpeg({quality:94}).toFile('media/cover.jpg')
await sharp('art/cover.png').resize(1536,864).webp({quality:88}).toFile('assets/cover.webp')
await sharp('art/summer.png').resize(900,1600).webp({quality:87}).toFile('assets/summer.webp')
await sharp('art/years.png').extract({left:1,top:1,width:623,height:623}).resize(768,768).png().toFile('media/icon.png')
await sharp('art/years.png').resize(960,960).webp({quality:86}).toFile('assets/years.webp')
await sharp('art/friends.png').resize(720,720).webp({quality:88}).toFile('assets/friends.webp')
await sharp('art/memories.png').resize(896,896).webp({quality:90}).toFile('assets/cards.webp')
// Start after a short overlap and blend the head into the tail for a soft wrap.
execFileSync(ffmpeg.path,['-loglevel','error','-y','-i','art/tide.mp3','-i','art/tide.mp3','-filter_complex',
 '[0:a]atrim=start=0.9,asetpts=PTS-STARTPTS[main];[1:a]atrim=end=0.9,asetpts=PTS-STARTPTS[head];[main][head]acrossfade=d=0.9:c1=tri:c2=tri[mix]',
 '-map','[mix]','-codec:a','libmp3lame','-b:a','112k','-ar','44100','assets/shore.mp3'],{windowsHide:true})
