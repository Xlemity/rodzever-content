# tools/rodzever-voces.py
import asyncio,json,os,subprocess,sys,time
try:
    import edge_tts
except ImportError:
    subprocess.check_call([sys.executable,"-m","pip","install","edge-tts"])
    import edge_tts
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUD=os.path.join(ROOT,"audio")
FB={"F":"en-US-JennyNeural","M":"en-US-GuyNeural"}
async def main():
    os.makedirs(AUD,exist_ok=True)
    items=json.load(open(os.path.join(ROOT,"tools","phrases.json"),encoding="utf-8"))
    try:
        names={v["ShortName"] for v in await edge_tts.list_voices()}
    except Exception:
        names=None
    todo=[i for i in items if not os.path.exists(os.path.join(AUD,i["k"]+".mp3"))]
    print(f"{len(items)} frases, {len(todo)} por generar",flush=True)
    sem=asyncio.Semaphore(4)
    st={"ok":0,"bad":0}
    async def one(i):
        voice=i["voice"]
        if names and voice not in names:
            voice=FB[i["g"] if i["vi"]==0 else ("M" if i["g"]=="F" else "F")]
        p=os.path.join(AUD,i["k"]+".mp3")
        async with sem:
            for t in range(4):
                try:
                    await edge_tts.Communicate(i["text"],voice).save(p+".tmp")
                    os.replace(p+".tmp",p)
                    st["ok"]+=1
                    break
                except Exception:
                    await asyncio.sleep(2*(t+1))
            else:
                st["bad"]+=1
        n=st["ok"]+st["bad"]
        if n%25==0:
            print(f"{n}/{len(todo)}",flush=True)
    await asyncio.gather(*[one(i) for i in todo])
    have=[i["k"] for i in items if os.path.exists(os.path.join(AUD,i["k"]+".mp3"))]
    json.dump({"v":int(time.time()),"f":have},open(os.path.join(AUD,"index.json"),"w"))
    print(f"listo: {len(have)} de {len(items)} con audio, fallaron {st['bad']}")
asyncio.run(main())
