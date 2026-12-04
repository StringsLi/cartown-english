"""Build the mini program's Ana voice clips from its English lesson catalogs."""

import argparse
import asyncio
from collections import defaultdict
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import wave
from array import array

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "src"
VOICE = "en-US-AnaNeural"
RATE = "-8%"
SAMPLE_RATE = 24000


def source(path):
    return (SOURCE / path).read_text(encoding="utf-8")


def phrase_hash(text):
    value = 0x811c9dc5
    for character in text:
        value = ((value ^ ord(character)) * 0x01000193) & 0xffffffff
    return f"{value:08x}"


def pronunciation(name):
    aliases = {
        "BYD": "B Y D", "BMW": "B M W", "MINIEV": "Mini E V", "SU7": "S U seven",
        "YU7": "Y U seven", "RAV4": "RAV four", "CS75": "C S seventy-five",
        "M03": "M zero three", "CR-V": "C R V", "A6L": "A six L", "L6": "L six",
        "H5": "H five", "M8": "M eight", "DM-i": "D M eye", "C10": "C ten",
        "MG": "M G", "GMC": "G M C", "JAC": "J A C", "XPeng": "X Peng",
    }
    return re.sub(r"\b(?:" + "|".join(aliases) + r")\b", lambda match: aliases[match[0]], name)


def quoted_property(content, name):
    match = re.search(rf"""\b{name}:\s*(['"])(.*?)\1(?=\s*[,}}])""", content)
    return match[2] if match else ""


def english_phrases():
    phrases = {
        "You are so brave!", "I see a car.", "Hello, world!", "Let's explore!", "Try again!",
        "Great job!", "1", "2", "3", "4", "5",
    }
    for path in ("mock/topics.ts", "mock/countries.ts", "mock/books.ts", "mock/cartown.ts"):
        text = source(path)
        for block in re.findall(r"\{([^{}]*?)\}", text, re.S):
            word = quoted_property(block, "word")
            sentence = quoted_property(block, "sentence")
            name = quoted_property(block, "name")
            task = quoted_property(block, "task")
            sentences = re.search(r"\bsentences:\s*\[([^\]]+)\]", block)
            if word and sentence:
                phrases.add(f"{word}. {sentence}")
            if name:
                phrases.update((name, f"Tap {name}."))
            if task:
                phrases.add(task)
            if sentences:
                phrases.update(re.findall(r'"([^"]+)"', sentences[1]))
    return {" ".join(text.split()) for text in phrases}


def collect():
    jobs = {}
    chants = {}
    numbers = dict(zip("12345", ("One", "Two", "Three", "Four", "Five")))

    def add(path, text, rate=RATE):
        if path in jobs:
            raise ValueError(f"Duplicate audio destination: {path}")
        jobs[path] = (numbers.get(text, text), rate)

    packaged = set(re.findall(r'"([a-f0-9]{8}\.mp3)"', source("services/audioCatalog.ts")))
    for text in sorted(english_phrases()):
        filename = phrase_hash(text) + ".mp3"
        add("pkg-phrases/static/audio/phrases/" + filename, pronunciation(text))
        if filename in packaged:
            add("pkg-reading/static/audio/phrases/" + filename, text)
    book_source = source("mock/books.ts")
    words = {file.stem: file.stem.replace("-", " ") for file in
             (ROOT / "docs/source-assets/audio-original/words").glob("*.wav")}
    for catalog in (book_source, source("mock/topics.ts")):
        for line, filename in re.findall(r'word: "([^"]+)"[^{}]*?audio: "/static/audio/words/([^"]+)\.mp3"', catalog):
            words[filename] = line
    for filename, text in sorted(words.items()):
        add(f"pkg-speaking/static/audio/library/words/{filename}.mp3", text)

    book_pages = book_source.split("const pageContent:", 1)[1].split("function findWord", 1)[0]
    for folder, story, lines in re.findall(r'folder: "([^"]+)"[\s,]+(?:vehicleStoryId: "([^"]+)",)?[^{}]*?sentences:\s*\[([^\]]+)\]', book_pages):
        book = story or folder
        for page, text in enumerate(re.findall(r'"([^"]+)"', lines), 1):
            add(f"pkg-speaking/static/audio/library/{book}/page{page:02}.mp3", text, "-10%")

    playground = source("mock/playground.ts")
    patterns = [
        (r'prompt: "([^"]+)", audio: `\$\{audioRoot\}/([a-z-]+)\.mp3', RATE),
        (r'word: "([^"]+)"[^\n]+?wordAudio: `\$\{audioRoot\}/([a-z-]+)\.mp3', RATE),
        (r'story: "([^"]+)",\s+storyAudio: `\$\{audioRoot\}/([a-z-]+)\.mp3', "-10%"),
    ]
    for pattern, rate in patterns:
        for text, filename in re.findall(pattern, playground):
            add(f"pkg-learning/static/playground-audio/{filename}.mp3", text, rate)
    for first, second, filename in re.findall(r'chantLyrics: \["([^"]+)", "([^"]+)"\],\s+chantAudio: `\$\{chantRoot\}/([a-z-]+)\.mp3', playground):
        chants[f"pkg-music/static/audio/{filename}.mp3"] = ((first, RATE), (second, RATE))
    for text, filename in re.findall(r'parentPhrase: "([^"]+)",\s+parentAudio: "/pkg-speaking/static/audio/([^"]+)"', playground):
        add("pkg-speaking/static/audio/" + filename, text)
    for text in sorted(set(re.findall(r'\{ en: "([^"]+)"', book_source))):
        add(f"pkg-speaking/static/audio/parent-questions/{phrase_hash(text)}.mp3", text)

    for text, filename in re.findall(r'text: "([^"]+)", audio: `\$\{adventureAudioRoot\}/([a-z-]+)\.mp3', source("mock/adventures.ts")):
        add(f"pkg-adventure/static/audio/{filename}.mp3", text)
    for filename, text in re.findall(r'\{ id: "([^"]+)", english: "([^"]+)", chinese:', source("pkg-family/catalog.ts")):
        add(f"pkg-family/static/audio/{filename}.wav", text)
    for filename, name in re.findall(r'\[\d+, "([^"]+)", "[^"]+", "[^"]+", "([^"]+)"', source("pkg-cars/bestSellingCars.ts")):
        name = pronunciation(name)
        add(f"static/audio/car-models/{filename}.mp3", name)
        add(f"pkg-speaking/static/audio/car-sentences/{filename}.mp3", f"This is the {name}.")

    space = json.JSONDecoder().raw_decode(source("mock/solarSystem.ts").split("export const spaceBodies: SpaceBody[] = ", 1)[1])[0]
    for body in space:
        add(body["audio"].lstrip("/"), body["name"])
        add(body["sentenceAudio"].lstrip("/"), body["sentence"])
        add(body["promptAudio"].lstrip("/"), f"Find {body['name']}.")
    add("pkg-space/static/audio/try-again.mp3", "Try again!")
    add("pkg-space/static/audio/great-job.mp3", "Great job!")

    buddy = json.loads(source("pkg-buddy/content.json"))
    lines = list(buddy["words"])
    for scene in buddy["scenes"]:
        for turn in scene["rounds"]:
            lines.append(turn["prompt"])
            lines.extend(choice[key] for choice in turn["choices"] for key in ("answer", "reply"))
    for story in buddy["stories"]:
        lines.extend(story["pages"])
    for line in lines:
        add(f"pkg-buddy/static/audio/{line['id']}.mp3", line["en"])
    return jobs, chants


def converted(source_audio, target, *, bitrate="24k", wav_rate=16000, chant=False):
    target.parent.mkdir(parents=True, exist_ok=True)
    options = ["-c:a", "pcm_s16le", "-ar", str(wav_rate)] if target.suffix == ".wav" else [
        "-c:a", "libmp3lame", "-ar", str(SAMPLE_RATE), "-b:a", bitrate, "-id3v2_version", "3"
    ]
    if chant:
        filters = []
    else:
        filters = ["-af", "areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-55dB,areverse,apad=pad_dur=0.16"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(source_audio), *filters, "-ac", "1", *options, str(target)], check=True)
    if not 1024 <= target.stat().st_size <= 200 * 1024:
        raise ValueError(f"Invalid clip size: {target}")


def chant_track(clips, target, temporary):
    speech = []
    for index, clip in enumerate(clips):
        audio = temporary / f"line-{index}.wav"
        converted(clip, audio, wav_rate=SAMPLE_RATE)
        with wave.open(str(audio), "rb") as wav_file:
            speech.append(array("h", wav_file.readframes(wav_file.getnframes())))
    first = int(0.7 * SAMPLE_RATE)
    second = max(int(4.5 * SAMPLE_RATE), first + len(speech[0]) + SAMPLE_RATE // 2)
    samples = [0.0] * max(int(10.2 * SAMPLE_RATE), second + len(speech[1]) + first)
    notes = (392, 440, 523, 440, 392, 330, 349, 392, 440, 523, 587, 523, 440, 392, 349, 330)
    for index, frequency in enumerate(notes):
        start = int((0.2 + index * 0.57) * SAMPLE_RATE)
        for offset in range(min(int(0.42 * SAMPLE_RATE), len(samples) - start)):
            time = offset / SAMPLE_RATE
            angle = 2 * math.pi * frequency * time
            samples[start + offset] += 0.065 * math.exp(-5 * time) * (math.sin(angle) + 0.2 * math.sin(2 * angle))
    for start, voice in zip((first, second), speech):
        for offset, sample in enumerate(voice):
            samples[start + offset] += 0.8 * sample / 32768
    mix = temporary / "chant.wav"
    with wave.open(str(mix), "wb") as wav_file:
        wav_file.setparams((1, 2, SAMPLE_RATE, 0, "NONE", "not compressed"))
        wav_file.writeframes(array("h", (round(max(-0.95, min(0.95, sample)) * 32767) for sample in samples)).tobytes())
    converted(mix, target, bitrate="56k", chant=True)


async def synthesize(key, cache, semaphore):
    text, rate = key
    token = sha256(f"{VOICE}\n{rate}\n{text}".encode()).hexdigest()
    target = cache / (token + ".mp3")
    if target.is_file() and target.stat().st_size > 1024:
        return target
    partial = target.with_suffix(".partial")
    async with semaphore:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(text, VOICE, rate=rate, connect_timeout=15, receive_timeout=35).save(str(partial))
                if partial.stat().st_size <= 1024:
                    raise ValueError("Empty Microsoft speech response")
                partial.replace(target)
                return target
            except Exception:
                partial.unlink(missing_ok=True)
                if attempt == 3:
                    raise
                await asyncio.sleep(2 * (attempt + 1))


async def main(args):
    jobs, chants = collect()
    if args.prefix:
        prefixes = tuple(args.prefix)
        jobs = {path: value for path, value in jobs.items() if path.startswith(prefixes)}
        chants = {path: value for path, value in chants.items() if path.startswith(prefixes)}
    clips = defaultdict(list)
    for path, key in jobs.items():
        clips[key].append(path)
    for parts in chants.values():
        for key in parts:
            clips[key]
    print(f"{len(jobs)} spoken clips, {len(chants)} chants, {len(clips)} distinct synthesis requests.", flush=True)
    if args.list:
        for path, (text, _) in jobs.items():
            print(f"{path}\t{text}")
        for path, parts in chants.items():
            print(f"{path}\t{' '.join(text for text, _ in parts)}")
        return
    if not clips:
        raise ValueError("No matching audio files")
    args.cache.mkdir(parents=True, exist_ok=True)
    semaphore = asyncio.Semaphore(6)
    generated = {}
    async def prepare(key):
        return key, await synthesize(key, args.cache, semaphore)
    tasks = [asyncio.create_task(prepare(key)) for key in clips]
    with tempfile.TemporaryDirectory(prefix="cartown-ana-render-") as folder:
        staging = Path(folder)
        for index, completed in enumerate(asyncio.as_completed(tasks), 1):
            key, clip = await completed
            generated[key] = clip
            for path in clips[key]:
                converted(clip, staging / path)
            if index % 40 == 0 or index == len(tasks):
                print(f"{index}/{len(tasks)} prepared", flush=True)
        for path, parts in chants.items():
            chant_track([generated[key] for key in parts], staging / path, staging)
        for path in (*jobs, *chants):
            destination = args.output / path
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(staging / path, destination)
    print(f"Rendered {len(jobs) + len(chants)} Ana audio files.", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=SOURCE)
    parser.add_argument("--cache", type=Path, default=Path(tempfile.gettempdir()) / "cartown-ana-cache")
    parser.add_argument("--prefix", action="append")
    parser.add_argument("--list", action="store_true")
    asyncio.run(main(parser.parse_args()))
