#!/usr/bin/env python3
"""Build dist/data/exam-sprint.json from verified textbook data and past exam papers."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CORE_PATH = ROOT / "dist" / "data" / "textbook-core.json"
OUT_PATH = ROOT / "dist" / "data" / "exam-sprint.json"


def load_core():
    data = json.loads(CORE_PATH.read_text(encoding="utf-8"))
    courses = {c["id"]: c for c in data["courses"]}
    missions = {}
    for cid, c in courses.items():
        for m in c["missions"]:
            missions[m["id"]] = m
    return courses, missions


def build_part1(missions):
    """Part I: Recognizing Topic Sentences (BT / TG / TS / IC) - 15%."""
    prose_items = [
        {
            "id": "p1-exam-sample",
            "tag": "2026样卷示例 · 教材 p.4",
            "group": "教材正文例句（Chapter 1 p.4–5）",
            "prompt": "Registering for college classes can both be a frustrating and an exciting experience for new students.",
            "answer": "BT",
            "explanation": "2026样卷第 1 题（改编自教材 p.4 原例句 Registering for college classes can be a frustrating experience for new students）。既有明确主题（Registering for college classes），又有可展开的控制思想（frustrating and exciting experience），语法完整，填 BT。"
        },
        {
            "id": "p1-prose-1",
            "tag": "教材正文 · p.4",
            "group": "教材正文例句（Chapter 1 p.4–5）",
            "prompt": "Driving on freeways.",
            "answer": "IC",
            "explanation": "只有动名词短语，没有谓语动词，不是完整句子，填 IC（Incomplete sentence）。"
        },
        {
            "id": "p1-prose-2",
            "tag": "教材正文 · p.4",
            "group": "教材正文例句（Chapter 1 p.4–5）",
            "prompt": "How to register for college classes.",
            "answer": "IC",
            "explanation": "只有“疑问词 + 不定式”名词短语，缺少主句谓语动词，填 IC。"
        },
        {
            "id": "p1-prose-3",
            "tag": "教材正文 · p.4",
            "group": "教材正文例句（Chapter 1 p.4–5）",
            "prompt": "The rise of indie films.",
            "answer": "IC",
            "explanation": "只有名词短语，没有谓语动词，属于不完整句，填 IC。"
        },
        {
            "id": "p1-prose-4",
            "tag": "教材正文 · p.4",
            "group": "教材正文例句（Chapter 1 p.4–5）",
            "prompt": "Driving on freeways requires skill and alertness.",
            "answer": "BT",
            "explanation": "Topic 为 Driving on freeways，Controlling idea 为 requires skill and alertness，范围适中且语法完整，填 BT。"
        },
        {
            "id": "p1-prose-5",
            "tag": "教材正文 · p.4",
            "group": "教材正文例句（Chapter 1 p.4–5）",
            "prompt": "The rise of indie films is due to several factors.",
            "answer": "BT",
            "explanation": "Topic 为 The rise of indie films，Controlling idea 为 is due to several factors（预示下文按原因展开），填 BT。"
        },
        {
            "id": "p1-prose-6",
            "tag": "教材正文 · p.5",
            "group": "教材正文例句（Chapter 1 p.4–5）",
            "prompt": "The Arabic origin of many English words is not always obvious.",
            "answer": "BT",
            "explanation": "教材 p.5 示范主题句：既有聚焦主题（Arabic origin of many English words），又有控制思想（not always obvious），填 BT。"
        },
        {
            "id": "p1-prose-7",
            "tag": "教材正文 · p.5",
            "group": "教材正文例句（Chapter 1 p.4–5）",
            "prompt": "The slang expression so long (meaning “good-bye”) is probably a corruption of the Arabic salaam.",
            "answer": "TS",
            "explanation": "教材 p.5 示范过窄句：只讲了 so long 这一个词的词源细节，适合做支撑句而不适合统领整段，填 TS（Too specific）。"
        },
        {
            "id": "p1-prose-8",
            "tag": "教材正文 · p.5",
            "group": "教材正文例句（Chapter 1 p.4–5）",
            "prompt": "English has been influenced by other languages.",
            "answer": "TG",
            "explanation": "教材 p.5 示范过宽句：范围太大，一本书都写不完，无法在一个段落内讲清，填 TG（Too general）。"
        },
    ]

    code_map = {"best": "BT", "general": "TG", "specific": "TS", "incomplete": "IC"}
    m = missions["paragraph-practice-1"]
    practice_items = []
    for it in m["items"]:
        if "-b" in it["id"]:
            continue
        ans = code_map[it["answer"]]
        raw_prompt = it["prompt"]
        # Format: "Group 1, a. A lunar eclipse is an omen of a coming disaster."
        prefix, sentence = raw_prompt.split(". ", 1)
        group_label = prefix.split(",")[0].strip()
        practice_items.append({
            "id": "p1-" + it["id"].replace("paragraph-practice-1-", ""),
            "tag": f"Practice 1A · {prefix}（p.6–7）",
            "group": f"Practice 1A · {group_label}",
            "prompt": sentence.strip(),
            "answer": ans,
            "explanation": it["explanation"]
        })

    return {
        "id": "part1",
        "code": "Part I",
        "title": "Recognizing Topic Sentences",
        "zhTitle": "识别主题句",
        "weight": "15%",
        "examSpec": "共 10 小题，每小题 1.5 分，共 15 分",
        "directions": "Read the following sentences carefully, and decide which are the best topic sentences and which are inappropriate topic sentences. Write BT for best topic sentence, TG for too general, TS for too specific or IC for incomplete sentence.",
        "options": [
            {"value": "BT", "label": "BT — Best topic sentence（最佳主题句）"},
            {"value": "TG", "label": "TG — Too general（过于宽泛）"},
            {"value": "TS", "label": "TS — Too specific（过于具体细节）"},
            {"value": "IC", "label": "IC — Incomplete sentence（语法不完整句）"}
        ],
        "tips": [
            "先抓 IC：检查有没有主句谓语动词。只有名词短语、动名词、不定式或从句（如 For example, Stonehenge... / Is made of... / Hybrid automobiles more economical...）直接选 IC。",
            "再分 TG 与 TS：只有宽泛大帽子（如 ...is interesting / ...is an important issue）选 TG；只给单一数据、单个例子或单条事实选 TS。",
            "确认 BT：既有聚焦的 Topic，又有能引出一段支撑内容的 Controlling idea。"
        ],
        "items": prose_items + practice_items
    }


def build_part2(missions):
    """Part II: Specific Supporting Details (O / F-NP / SSD) - 15%."""
    prose_items = [
        {
            "id": "p2-exam-sample",
            "tag": "2026样卷示例 · 教材 p.40",
            "prompt": "Photographs of ultra-thin fashion models send the wrong message to girls and young women.",
            "answer": "O",
            "explanation": "2026样卷第 1 题（教材 p.40 原例句）。含有主观价值判断 wrong message，属于个人观点，不能直接作为客观论据，填 O（Opinion）。"
        },
        {
            "id": "p2-prose-1",
            "tag": "教材正文 · p.40",
            "prompt": "Fashion models are unnaturally thin.",
            "answer": "F-NP",
            "explanation": "教材 p.40 三级对比原例句：陈述了一个可验证的现象，但未给出具体体重/比例数据证明“多瘦才算 unnaturally thin”，填 F-NP（Fact that needs proof）。"
        },
        {
            "id": "p2-prose-2",
            "tag": "教材正文 · p.40",
            "prompt": "The average model weighs 25 percent less than the average woman of the same height.",
            "answer": "SSD",
            "explanation": "教材 p.40 三级对比原例句：给出了 25 percent less 与 same height 的具体统计对比数据，可直接作为具体支撑细节，填 SSD。"
        },
        {
            "id": "p2-prose-3",
            "tag": "教材正文 · p.39",
            "prompt": "Men are better drivers than women.",
            "answer": "O",
            "explanation": "教材 p.39 原例句：better 属于典型主观评价与偏见态度，填 O。"
        },
        {
            "id": "p2-prose-4",
            "tag": "教材正文 · p.39",
            "prompt": "Smoking is a bad habit.",
            "answer": "O",
            "explanation": "教材 p.39 原例句：bad habit 属于主观价值判断，填 O。"
        },
        {
            "id": "p2-prose-5",
            "tag": "教材正文 · p.39",
            "prompt": "English is an easy language to learn.",
            "answer": "O",
            "explanation": "教材 p.39 原例句：easy 因人而异，属于主观感受与观点，填 O。"
        },
        {
            "id": "p2-prose-6",
            "tag": "教材正文 · p.40",
            "prompt": "Women live longer than men.",
            "answer": "F-NP",
            "explanation": "教材 p.40 明确点名：While a fact, it needs proof（读者需要具体预期寿命统计数据来证实），填 F-NP。"
        },
        {
            "id": "p2-prose-7",
            "tag": "教材正文 · p.40",
            "prompt": "Cigarettes are addictive.",
            "answer": "F-NP",
            "explanation": "教材 p.40 明确点名：客观事实断言但尚需医学成分或成瘾率证据支撑，填 F-NP。"
        },
    ]

    m = missions["support-practice-1"]
    practice_items = []
    idx = 0
    for it in m["items"]:
        if it.get("answer") not in ("O", "F-NP", "SSD"):
            continue
        idx += 1
        practice_items.append({
            "id": f"p2-prac-{idx}",
            "tag": f"Practice 1 · 第 {idx} 题（p.40–41）",
            "prompt": it["prompt"].strip(),
            "answer": it["answer"],
            "explanation": it["explanation"]
        })

    return {
        "id": "part2",
        "code": "Part II",
        "title": "Specific Supporting Details",
        "zhTitle": "具体支撑细节判别",
        "weight": "15%",
        "examSpec": "共 10 小题，每小题 1.5 分，共 15 分",
        "directions": "Decide which of the following statements is an opinion (O), a fact that needs proof (F-NP), or a specific supporting detail (SSD).",
        "options": [
            {"value": "O", "label": "O — Opinion（主观观点/价值判断）"},
            {"value": "F-NP", "label": "F-NP — Fact that needs proof（尚需证据的事实断言）"},
            {"value": "SSD", "label": "SSD — Specific supporting detail（具体数据/年份/案例/引语）"}
        ],
        "tips": [
            "看到主观评价词（wrong, bad, easy, severe enough, more serious than, should, exciting）→ 选 O。",
            "客观陈述趋势或现象（如 is increasing rapidly / most people do not... / happens to ordinary people），但没给具体数字、年份、机构或具名例子 → 选 F-NP。",
            "给出具体年份、百分比、金额、机构调查（如 FTC）或具名当事人的直接引语/具体案例 → 选 SSD。"
        ],
        "items": prose_items + practice_items
    }


def build_part3():
    """Part III: Transition Words and Phrases (Banked Cloze, exact capitalization check) - 10%."""
    passages = [
        {
            "id": "p3-gene-concerns",
            "title": "Passage 1 · Genetic Engineering: Potential Risks",
            "tag": "2026样卷原题 · Coherence Practice 6 第2段（p.30）",
            "box": ["however", "because", "furthermore", "also", "as a result"],
            "segments": [
                "On the other hand, not everyone is positive about gene-splicing technology. Some people feel that it could have terrible consequences. In fact, a type of corn engineered to kill a certain insect pest ",
                {"blank": 1, "answer": "also", "note": "句中实义动词前，小写 also 表示“也威胁到帝王蝶”。"},
                " threatened to annihilate desirable monarch butterflies. In another accident, a genetically engineered type of corn that was approved only for animal consumption ",
                {"blank": 2, "answer": "because", "note": "引导原因状语从句（无逗号阻隔），小写 because。"},
                " it was toxic to humans accidentally cross-pollinated with corn grown for humans. ",
                {"blank": 3, "answer": "As a result", "note": "位于句首且后接逗号，表示因果结论，首字母必须大写：As a result。"},
                ", many countries banned imports of genetically modified corn for several years. ",
                {"blank": 4, "answer": "Furthermore", "note": "位于句首且后接逗号，补充克隆人这一更深层的担忧，首字母大写：Furthermore。"},
                ", the ability to clone human beings is a possibility that frightens many people. In 2004, two South Korean scientists reported that they had successfully cloned a human embryo (Dreifus). The embryo did not develop into a baby; ",
                {"blank": 5, "answer": "however", "note": "位于分号之后、逗号之前，转折副词小写：however。"},
                ", it is possible that one could do so in the future, a possibility that not everyone is comfortable with."
            ]
        },
        {
            "id": "p3-gene-benefits",
            "title": "Passage 2 · Genetic Engineering: Agricultural Benefits",
            "tag": "样卷同源姊妹段 · Coherence Practice 6 第1段（p.29）",
            "box": ["for example", "indeed", "because of", "on the one hand", "in addition"],
            "segments": [
                "Genetic research has produced both exciting and frightening possibilities. Scientists are now able to create new forms of life in the laboratory ",
                {"blank": 1, "answer": "because of", "note": "后接名词短语 the development of gene splicing，填介词短语 because of。"},
                " the development of gene splicing. ",
                {"blank": 2, "answer": "On the one hand", "note": "与下段开头 On the other hand 呼应，位于句首需大写：On the one hand。"},
                ", the ability to create life in the laboratory could greatly benefit humankind. One beneficial application of gene splicing is in agriculture. ",
                {"blank": 3, "answer": "For example", "note": "引出富含维生素 A 水稻的具体实例，句首大写：For example。"},
                ", researchers have engineered a more nutritious type of rice that could help alleviate the serious problem of vitamin A deficiency. It is estimated that 124 million children worldwide lack vitamin A, putting them at risk of permanent blindness and other health issues. ",
                {"blank": 4, "answer": "In addition", "note": "追加鱼、草莓、奶牛等更多农业应用，句首大写：In addition。"},
                ", genetic engineers have created larger fish, frost-resistant strawberries, and cows that produce more milk. ",
                {"blank": 5, "answer": "Indeed", "note": "总结强调农业已经从中受益，句首大写：Indeed。"},
                ", agriculture has already benefited from the promise of genetic engineering."
            ]
        },
        {
            "id": "p3-ocean-salinity",
            "title": "Passage 3 · Ocean Salinity in Different Climate Zones",
            "tag": "高频原段 · Coherence Practice 5 第2段（p.26）",
            "box": ["therefore", "for example", "furthermore", "on the other hand", "first of all"],
            "segments": [
                "One difference among the world’s seas and oceans is that the salinity varies in different climate zones. ",
                {"blank": 1, "answer": "For example", "note": "用波罗的海与红海的盐度对比举例，句首大写：For example。"},
                ", the Baltic Sea in northern Europe is only one-fourth as saline as the Red Sea in the Middle East. There are two reasons for this. ",
                {"blank": 2, "answer": "First of all", "note": "承接 two reasons 引出第一个原因，句首大写：First of all。"},
                ", in warm climate zones, water evaporates rapidly; ",
                {"blank": 3, "answer": "therefore", "note": "分号后、逗号前表示结果（蒸发快，因此盐浓度更高），小写：therefore。"},
                ", the concentration of salt is greater. Second, the surrounding land is dry; consequently, it does not contribute much freshwater to dilute the salty seawater. In cold climate zones, ",
                {"blank": 4, "answer": "on the other hand", "note": "句中双逗号插入，与前文 warm climate zones 对比，小写：on the other hand。"},
                ", water evaporates slowly. ",
                {"blank": 5, "answer": "Furthermore", "note": "句首大写补充融雪径流稀释海水的另一因素：Furthermore。"},
                ", the runoff created by melting snow adds a considerable amount of freshwater to dilute the saline seawater."
            ]
        },
        {
            "id": "p3-time-obsessed",
            "title": "Passage 4 · North Americans and Time",
            "tag": "原书方框选词题 · Coherence Practice 7B（p.31）",
            "box": ["for example", "in fact", "similarly", "also", "indeed", "second"],
            "segments": [
                "One stereotype about North Americans says that they are obsessed with time. It sometimes seems true that for North Americans, time seems as valuable as money. ",
                {"blank": 1, "answer": "In fact", "note": "递进强调他们甚至直接说“时间就是金钱”，句首大写：In fact。"},
                ", they even say, “Time is money.” ",
                {"blank": 2, "answer": "Also", "note": "引出另一项语言层面的观察，句首大写：Also。"},
                ", have you noticed how many verbs can be followed by both time and money? ",
                {"blank": 3, "answer": "For example", "note": "列举 spend/save/lose time 等具体动词搭配，句首大写：For example。"},
                ", you can spend time, save time, lose time, find time, make time, waste time, and run out of time. ",
                {"blank": 4, "answer": "Similarly", "note": "类比这些动词同样适用于 money，句首大写：Similarly。"},
                ", you can spend, save, lose, find, make, waste, and run out of money. ",
                {"blank": 5, "answer": "Second", "note": "引出第二条证据（把时间当作可拥有的物品），句首大写：Second。"},
                ", North Americans seem to regard time as a “thing” that one can own. A third piece of evidence that North Americans are obsessed with time is their fanaticism about always being on time. ",
                {"blank": 6, "answer": "Indeed", "note": "进一步强调迟到者面临从皱眉不满到丢工作的惩罚，句首大写：Indeed。"},
                ", people who are habitually late risk punishment ranging from frowning disapproval to losing their jobs."
            ]
        },
        {
            "id": "p3-bluray",
            "title": "Passage 5 · Move Over, DVD. Here Comes BD!",
            "tag": "高频原段 · Coherence Practice 7C（p.32）",
            "box": ["in contrast", "as a result", "another", "in addition", "clearly"],
            "segments": [
                "First, CDs brought digital sound into our homes. Then DVD technology brought digital sound and video and revolutionized the movie industry. Soon there will be ",
                {"blank": 1, "answer": "another", "note": "修饰单数名词 revolution（“另一场革命”），句中小写：another。"},
                " revolution: Blu-ray discs (BDs). A Blu-ray disc will have several advantages. First, it has an enormous data storage capacity. A single-sided DVD can hold 4.7 gigabytes of information, about the size of an average 2-hour movie. A single-sided BD, ",
                {"blank": 2, "answer": "in contrast", "note": "双逗号插入对比 DVD 的 4.7GB 与 BD 的 27GB，句中小写：in contrast。"},
                ", can hold up to 27 gigabytes, enough for 13 hours of standard video. A second advantage is that a BD can record, store, and play back high-definition video because of its larger capacity. ",
                {"blank": 3, "answer": "In addition", "note": "追加更高数据传输速率这一优势，句首大写：In addition。"},
                ", a BD has a higher data transfer rate—36 megabits per second—than today’s DVDs, which transfer at 10 megabits per second. ",
                {"blank": 4, "answer": "As a result", "note": "传输速率更高，因此一个半小时即可录制 25GB，句首大写：As a result。"},
                ", a BD can record 25 gigabytes of data in just over an hour and a half. ",
                {"blank": 5, "answer": "Clearly", "note": "总括推论 BD 普及后将占领市场，句首大写：Clearly。"},
                ", because of their large storage capacity and comparable cost, BDs will probably take over the market when they become widely available."
            ]
        },
        {
            "id": "p3-machine-translation",
            "title": "Passage 6 · Machine Translation of Languages",
            "tag": "逻辑顺序原段 · Coherence Practice 10 第1段（p.34）",
            "box": ["finally", "for example", "after that", "first", "next"],
            "segments": [
                "The process of machine translation of languages is complex. To translate a document from English into Japanese, ",
                {"blank": 1, "answer": "for example", "note": "双逗号插入，以英译日为例说明机器翻译流程，句中小写：for example。"},
                ", the computer ",
                {"blank": 2, "answer": "first", "note": "置于主语 the computer 与动词 analyzes 之间表第一步，小写：first。"},
                " analyzes an English sentence, determining its grammatical structure and identifying the subject, verb, objects, and modifiers. ",
                {"blank": 3, "answer": "Next", "note": "第二步由英日词典逐词翻译，句首大写：Next。"},
                ", the words are translated by an English-Japanese dictionary. ",
                {"blank": 4, "answer": "After that", "note": "第三步按日语语法重组生硬词串，句首大写：After that。"},
                ", another part of the computer program analyzes the resulting awkward jumble of words and meanings and produces an intelligible sentence based on the rules of Japanese syntax. ",
                {"blank": 5, "answer": "Finally", "note": "最后一步由人工双语编辑润色，句首大写：Finally。"},
                ", a human bilingual editor polishes the computer-produced translation."
            ]
        },
        {
            "id": "p3-managers",
            "title": "Passage 7 · French and U.S. Management Styles",
            "tag": "对比逻辑原段 · Coherence Practice 10 第2段（p.35）",
            "box": ["in contrast", "for example", "on the other hand", "furthermore", "in addition"],
            "segments": [
                "French and U.S. business managers have decidedly different management styles. French meetings, ",
                {"blank": 1, "answer": "for example", "note": "以法国会议漫长散漫为例，句中双逗号插入小写：for example。"},
                ", are long and rambling and rarely end on time. ",
                {"blank": 2, "answer": "Furthermore", "note": "递进补充法国会议往往没有定论就结束，句首大写：Furthermore。"},
                ", meetings often end without closure. Managers in the United States, ",
                {"blank": 3, "answer": "on the other hand", "note": "转向对比美国管理者的准时与行动计划，句中双逗号插入小写：on the other hand。"},
                ", make an effort to start and stop a meeting on time, and North American business meetings typically end with decisions and action plans. Another difference involves documentation. North Americans adore documentation; they have a procedure manual for everything. The French, ",
                {"blank": 4, "answer": "in contrast", "note": "对比法国人对流程手册的态度，句中小写：in contrast。"},
                ", think this is childish. French managers find it difficult to stick to a schedule, but U.S. managers are intolerant of delays. ",
                {"blank": 5, "answer": "In addition", "note": "追加上下级沟通方式的差异，句首大写：In addition。"},
                ", the French prefer to work alone, whereas North Americans like to work in teams."
            ]
        },
        {
            "id": "p3-gold",
            "title": "Passage 8 · Gold: Beauty and Utility",
            "tag": "经典模型段 · Chapter 1 & 2 Model Gold（p.3 / p.22）",
            "box": ["for example", "in conclusion", "therefore", "another", "first of all"],
            "segments": [
                "Gold, a precious metal, is prized for two important characteristics. ",
                {"blank": 1, "answer": "First of all", "note": "引出黄金的第一个特征（光泽美丽且耐腐蚀），句首大写：First of all。"},
                ", gold has a lustrous beauty that is resistant to corrosion. ",
                {"blank": 2, "answer": "Therefore", "note": "耐腐蚀，因此适合制作珠宝与硬币，句首大写：Therefore。"},
                ", it is suitable for jewelry, coins, and ornamental purposes. Gold never needs to be polished and will remain beautiful forever. ",
                {"blank": 3, "answer": "For example", "note": "以 25 个世纪前的马其顿金币为例，句首大写：For example。"},
                ", a Macedonian coin remains as untarnished today as the day it was made 25 centuries ago. ",
                {"blank": 4, "answer": "Another", "note": "修饰单数名词短语 important characteristic，引出第二个特征（工业与科学用途），句首大写：Another。"},
                " important characteristic of gold is its usefulness to industry and science. For many years, it has been used in hundreds of industrial applications, such as photography and dentistry, as well as in astronauts’ suits. ",
                {"blank": 5, "answer": "In conclusion", "note": "总结段末句重申两大特征，句首大写：In conclusion。"},
                ", gold is treasured not only for its beauty but also for its utility."
            ]
        }
    ]

    return {
        "id": "part3",
        "code": "Part III",
        "title": "Transition Words and Phrases",
        "zhTitle": "过渡词方框选词填空",
        "weight": "10%",
        "examSpec": "共 10 小题（2 篇短文 × 5 空），每小题 1 分，共 10 分",
        "directions": "Fill in each blank in the following passage with an appropriate transition word or phrase from the box. Use each word or phrase only once. Capitalize the initial letter if necessary.",
        "tips": [
            "严格检查大小写：题干明确要求 Capitalize the initial letter if necessary。凡是在句号后（句首）的空，首字母必须大写；在分号后或双逗号句中插入的空，首字母必须小写！",
            "看标点秒锁词性：两分句之间没有句号/分号且空后无逗号（如 ...consumption ______ it was toxic...），只能填从属连词（because / although / while）或介词（because of）。",
            "句首空后紧跟逗号（______, ...）或分号后紧跟逗号（; ______, ...），填副词/介词短语过渡词（However, Furthermore, Therefore, As a result, For example, In addition）。"
        ],
        "passages": passages
    }


def build_part4():
    """Part IV: Introductory Paragraphs (Sentence Ordering) - 20%."""
    paragraphs = [
        {
            "id": "p4-culture-shock",
            "title": "Paragraph 1 · Culture Shock（漏斗式引言 Funnel）",
            "tag": "2026样卷原题 · 核心必背 1/7（教材 p.60 Four Introductions #1）",
            "priority": "core",
            "introType": "Funnel（漏斗式：从跨国旅行兴奋感逐步收束到文化休克五阶段论点句）",
            "sentences": [
                {"num": 1, "text": "Soon, however, this sensory bombardment becomes sensory overload."},
                {"num": 2, "text": "Culture shock is more than jet lag or homesickness, and it affects nearly everyone who enters a new culture — tourists, business travelers, diplomats, and students alike."},
                {"num": 3, "text": "Moving to a new country can be an exciting, even exhilarating experience."},
                {"num": 4, "text": "Suddenly, new experiences seem stressful rather than stimulating, and delight turns into discomfort."},
                {"num": 5, "text": "Although not everyone experiences culture shock in exactly the same way, many experts agree that it has roughly five stages."},
                {"num": 6, "text": "In a new environment, you somehow feel more alive. Seeing new sights, eating new food, hearing the foreign sounds of a new language, and feeling a different climate against your skin stimulate your senses as never before."},
                {"num": 7, "text": "This is the phenomenon known as culture shock."}
            ],
            "answerOrder": [3, 6, 1, 4, 7, 2, 5],
            "explanation": "抓指代链：3（搬去新国家很兴奋）→ 6（具体感官 stimulate your senses）→ 1（this sensory bombardment 紧接第6句 senses！）→ 4（overload 导致兴奋变不适 discomfort）→ 7（This 指代上述转变，点出 culture shock）→ 2（顶针解释 Culture shock is more than...）→ 5（末句 Thesis：指出大致分五个阶段）。"
        },
        {
            "id": "p4-surtsey",
            "title": "Paragraph 2 · The Birth of Surtsey Island（故事式引言 Dramatic Story）",
            "tag": "核心必背 2/7（教材 p.60 Four Introductions #2）",
            "priority": "core",
            "introType": "Dramatic / Interesting Story（叙事式：按时间顺序讲述冰岛海底火山喷发成岛，末句点出科学价值论点）",
            "sentences": [
                {"num": 1, "text": "When they got closer, they discovered that the smoke was not from a boat on fire; rather, it was from an undersea volcano about to erupt."},
                {"num": 2, "text": "The birth of Surtsey, as the island is named, offered scientists an extraordinary opportunity to learn how life takes hold on a sterile landmass."},
                {"num": 3, "text": "On November 14, 1963, a few miles off the southern coast of Iceland, the crew of a fishing boat noticed smoke on the horizon."},
                {"num": 4, "text": "The volcano continued to erupt for about four years, eventually creating an island about 1 square mile in area and 560 feet in height."},
                {"num": 5, "text": "Thinking that another fishing boat was on fire, they went to investigate."},
                {"num": 6, "text": "The fishermen had witnessed a rare event—the violent birth of an island."},
                {"num": 7, "text": "The next day, ash, cinders, and pumice were blown 1,000 feet into the air."}
            ],
            "answerOrder": [3, 5, 1, 7, 6, 4, 2],
            "explanation": "按时间与指代推进：3（1963年11月14日渔船看到海平线冒烟）→ 5（以为别的渔船着火前去查看）→ 1（靠近才发现不是船着火而是海底火山）→ 7（The next day 次日火山灰喷上高空）→ 6（渔民目睹了罕见的岛屿诞生）→ 4（持续喷发四年形成 1 平方英里新岛）→ 2（末句 Thesis：Surtsey 岛的诞生为科学家提供了绝佳研究机会）。"
        },
        {
            "id": "p4-dark-chocolate",
            "title": "Paragraph 3 · Dark Chocolate & Conflicting Food News（惊人事实式 Surprising Facts）",
            "tag": "核心必背 3/7（教材 p.61 Four Introductions #3）",
            "priority": "core",
            "introType": "Surprising Statistics or Facts（吸睛事实式：用黑巧克力有益心脏的反常识新闻引入食品资讯混乱的论点）",
            "sentences": [
                {"num": 1, "text": "It seems that eating a small piece of dark chocolate regularly can reduce the risk of heart disease because dark chocolate—but not milk chocolate or white chocolate—contains high amounts of flavenoids, powerful cholesterol-fighting compounds."},
                {"num": 2, "text": "There are so many conflicting news stories about which foods are good for you that it is often difficult to make the right choices at the supermarket."},
                {"num": 3, "text": "Got high blood pressure? Try a truffle. Worried about heart disease? Buy a bon-bon."},
                {"num": 4, "text": "What is the next health food going to be? Ice cream? Sugar cookies?"},
                {"num": 5, "text": "It’s the best news in years!"},
                {"num": 6, "text": "Studies in two prestigious scientific journals say dark chocolate is good for you."}
            ],
            "answerOrder": [3, 5, 6, 1, 4, 2],
            "explanation": "推进逻辑：3（俏皮设问开场：高血压吃松露巧克力？）→ 5（感叹这是多年最好消息！）→ 6（点出消息内容：两家权威期刊称黑巧克力有益健康）→ 1（具体解释原因：黑巧克力含类黄酮降胆固醇）→ 4（反问下一个健康食品难道是冰淇淋曲奇？）→ 2（末句 Thesis：关于健康食物的新闻众说纷纭，超市选购令人无所适从）。"
        },
        {
            "id": "p4-immigrants",
            "title": "Paragraph 4 · Immigrants in the United States（历史背景式 Historical Background）",
            "tag": "核心必背 4/7（教材 p.61 Four Introductions #4）",
            "priority": "core",
            "introType": "Historical Background（历史年代式：严格按 1620 → 17-18世纪 → 19世纪初 → 19世纪末 → 20世纪 → 总结 → 论点句排序！）",
            "sentences": [
                {"num": 1, "text": "Later in the nineteenth century, the first immigrants from China came as contract laborers to build the railroads connecting East and West."},
                {"num": 2, "text": "Their ability to adjust to life in their adopted land has depended on several factors."},
                {"num": 3, "text": "The Pilgrims who arrived in Massachusetts in 1620 came to find religious freedom."},
                {"num": 4, "text": "Immigrants from northern and southern Europe came in the early nineteenth century to escape poor economic conditions at home."},
                {"num": 5, "text": "Indeed, the United States has seen immigrants come from many different parts of the world, and they have come for many different reasons."},
                {"num": 6, "text": "In the seventeenth and eighteenth centuries, large numbers of African men and women were brought as slaves to work on large plantations in the South."},
                {"num": 7, "text": "In the twentieth century, political and economic refugees arrived from Asia, Eastern Europe, and Latin America."}
            ],
            "answerOrder": [3, 6, 4, 1, 7, 5, 2],
            "explanation": "送分年代链：3（1620）→ 6（seventeenth and eighteenth centuries）→ 4（early nineteenth century）→ 1（Later in the nineteenth century）→ 7（twentieth century）→ 5（Indeed 总结来自世界各地、原因各异）→ 2（末句 Thesis：Their ability to adjust... depended on several factors）。"
        },
        {
            "id": "p4-handshake",
            "title": "Paragraph 5 · Shaking Hands Across Cultures（课后原题 1 · Funnel）",
            "tag": "核心必背 5/7 · 教材原题（p.62 Practice 1 Paragraph 1）",
            "priority": "core",
            "introType": "Funnel（漏斗式：各地见面礼仪不同 → 鞠躬或握手 → 英语国家握手 → 握手传递性格 → 恰当与不恰当对比 → 四个要素论点句）",
            "sentences": [
                {"num": 1, "text": "If done properly, a handshake gives the impression of strength and honesty, and if done improperly, it conveys weakness and dishonesty."},
                {"num": 2, "text": "In some cultures, people bow, and in others, they shake hands."},
                {"num": 3, "text": "In English-speaking countries, shaking hands is the custom."},
                {"num": 4, "text": "A proper handshake has four ingredients: pressure, pumps, eye contact, and verbal message."},
                {"num": 5, "text": "The way people greet each other when they meet for the first time varies from culture to culture."},
                {"num": 6, "text": "How one shakes hands sends an important message about one’s character."}
            ],
            "answerOrder": [5, 2, 3, 6, 1, 4],
            "explanation": "教材原题题号完全一致！漏斗收束：5（各国初次见面问候方式不同）→ 2（有的鞠躬，有的握手）→ 3（收窄到英语国家习俗是握手）→ 6（收窄到握手方式传递性格信息）→ 1（正面/反面具体印象对比）→ 4（末句 Thesis：恰当握手有四个要素）。"
        },
        {
            "id": "p4-mrx-mexico",
            "title": "Paragraph 6 · Mr. X and the Mexican Plant（课后原题 2 · Story）",
            "tag": "核心必背 6/7 · 教材原题（p.62 Practice 1 Paragraph 2）",
            "priority": "core",
            "introType": "Interesting Story（故事式：英国经理去墨西哥管工厂 → 八个月说教无效 → 新设备运到办派对 → 员工主动布置 → 主管认可 buena gente → 问题迎刃而解 → 跨文化经商论点句）",
            "sentences": [
                {"num": 1, "text": "To celebrate the occasion, Mr. X decided to throw a big party at the plant."},
                {"num": 2, "text": "Mr. X went to Mexico from England to manage a milk pasteurization plant."},
                {"num": 3, "text": "Then one day an impressive new pasteurization unit arrived and was installed."},
                {"num": 4, "text": "The employees did most of the planning and draped the new unit with garlands."},
                {"num": 5, "text": "During the party one of Mr. X’s supervisors took him aside and said, “Now we see that you are buena gente; from now on I am sure everyone will really try to do their best for you.”"},
                {"num": 6, "text": "And so it was—neither punctuality nor quality checks were any longer needed."},
                {"num": 7, "text": "This story illustrates the need to understand that doing business in a different culture demands an understanding of the culture."},
                {"num": 8, "text": "The party was a great success, and everybody had a good time."},
                {"num": 9, "text": "For eight months, he tried every way possible to convince his workers of the importance of punctuality and of checking every detail of their work."},
                {"num": 10, "text": "The response was always, “Yes, yes, we will do our best,” but nothing ever changed."}
            ],
            "answerOrder": [2, 9, 10, 3, 1, 4, 8, 5, 6, 7],
            "explanation": "教材原题题号完全一致！故事线：2（背景：从英国去墨西哥管牛奶厂）→ 9（前八个月苦口婆心抓准时与细节）→ 10（员工嘴上答应但毫无改变）→ 3（转机：某天新设备运抵安装）→ 1（the occasion 指新设备安装，决定办派对）→ 4（筹备：员工承担大部分策划并挂花环）→ 8（派对非常成功）→ 5（派对期间主管私下夸他是好人并承诺尽力）→ 6（结果果然如此 And so it was）→ 7（末句 Thesis：This story illustrates...）。"
        },
        {
            "id": "p4-earthquakes",
            "title": "Paragraph 7 · Predicting Earthquakes（课后原题 3 · Surprising Statistics）",
            "tag": "核心必背 7/7 · 教材原题（p.63 Practice 1 Paragraph 3）",
            "priority": "core",
            "introType": "Surprising Statistics（惊人数据式：1976唐山大地震 → 1990/2003伊朗地震 → 全球年均伤亡与损失 → 科学家预测屡屡受挫 → 目前研究四种主要预测方法）",
            "sentences": [
                {"num": 1, "text": "Currently under study are four main methods for predicting when and where the next Big One will occur."},
                {"num": 2, "text": "In 1976, an earthquake in Tangshan, China, killed over 250,000 people."},
                {"num": 3, "text": "In an average year, earthquakes kill 10,000 people worldwide and cause millions of dollars worth of property damage."},
                {"num": 4, "text": "Iran suffered more than 80,000 deaths in two massive quakes in 1990 and 2003."},
                {"num": 5, "text": "Scientists keep trying to find ways to predict earthquakes—so far without much success."}
            ],
            "answerOrder": [2, 4, 3, 5, 1],
            "explanation": "教材原题题号完全一致！2（1976唐山特大伤亡）→ 4（1990与2003伊朗惨重伤亡，具体年份先列）→ 3（过渡到全球年均 In an average year 伤亡与财产损失）→ 5（引出地震预测难题：科学家一直在尝试但成效不大）→ 1（末句 Thesis：目前正在研究四种预测方法）。"
        },
        {
            "id": "p4-native-american",
            "title": "Paragraph 8 · Native American Influences on U.S. Culture（同章主范文引言）",
            "tag": "同章扩展 8/10（教材 p.58 Writing Model 首段）",
            "priority": "extended",
            "introType": "Historical Background（同章第一篇完整范文的引言段，末句以四个并列名词亮出全文四段结构）",
            "sentences": [
                {"num": 1, "text": "As always happens when two or more cultures come into contact, there was a cultural exchange."},
                {"num": 2, "text": "As a result, Native Americans have made many valuable contributions to modern U.S. culture, particularly in the areas of language, art, food, and government."},
                {"num": 3, "text": "When the first Europeans came to the North American continent, they encountered the completely new cultures of the Native American peoples of North America."},
                {"num": 4, "text": "Native Americans adopted some of the Europeans’ ways, and the Europeans adopted some of their ways."},
                {"num": 5, "text": "Native Americans, who had highly developed cultures in many respects, must have been as curious about the strange European manners and customs as the Europeans were curious about them."}
            ],
            "answerOrder": [3, 5, 1, 4, 2],
            "explanation": "3（首批欧洲人抵达北美遇到原住民文化）→ 5（双方对彼此习俗同样好奇）→ 1（文化接触必然产生文化交流 cultural exchange）→ 4（具体解释双向交流：彼此吸收对方做法）→ 2（末句 Thesis：As a result 引出语言、艺术、食物、政府四大贡献）。"
        },
        {
            "id": "p4-controlling-stress",
            "title": "Paragraph 9 · Controlling Stress（同章骨架范文引言）",
            "tag": "同章扩展 9/10（教材 p.74 Practice 7 Essay 1 首段）",
            "priority": "extended",
            "introType": "Funnel（漏斗式：现代成年人繁忙日程 → 压力影响所有人 → 引发多种躯体疾病 → 无法根治但可控制 → 四种控制方法论点句）",
            "sentences": [
                {"num": 1, "text": "It can cause a variety of physical disorders ranging from headaches to stomach ulcers and even alcoholism."},
                {"num": 2, "text": "A person can learn to control stress in four ways."},
                {"num": 3, "text": "The busy schedules that most adults face every day have created a growing health problem in the modern world."},
                {"num": 4, "text": "Stress, like the common cold, is a problem that cannot be cured; however, it can be controlled."},
                {"num": 5, "text": "Stress affects almost everyone, from the highly pressured executive to the busy homemaker or student."}
            ],
            "answerOrder": [3, 5, 1, 4, 2],
            "explanation": "3（现代成年人繁忙日程造就健康问题）→ 5（点明该问题即 Stress 且影响几乎所有人）→ 1（It 指代 Stress，说明其导致的各类躯体危害）→ 4（转折过渡：虽不能治愈但可以控制 it can be controlled）→ 2（末句 Thesis：顶针承接 control stress in four ways）。"
        },
        {
            "id": "p4-icebergs",
            "title": "Paragraph 10 · Icebergs: A Potential Source of Water（同章练习范文引言）",
            "tag": "同章扩展 10/10（教材 p.69 Practice 5B 首段）",
            "priority": "extended",
            "introType": "Funnel（漏斗式：干旱国寻找水源 → 方法一海水淡化 → 方法二拖运冰山 → 具体如何包裹拖运 → 虽有潜力但需解决实际问题）",
            "sentences": [
                {"num": 1, "text": "According to this method, large icebergs from Antarctica would be wrapped in cloth or plastic, tied to powerful tugboats by strong ropes, and towed to the countries needing freshwater."},
                {"num": 2, "text": "In countries where rainfall is very sparse, scientists must constantly seek ways to increase supplies of water."},
                {"num": 3, "text": "While this plan may have some potential, there are certain practical problems that must be solved."},
                {"num": 4, "text": "One method being considered is the use of desalination plants, which would remove salt from seawater."},
                {"num": 5, "text": "Another method being considered is the towing of icebergs."}
            ],
            "answerOrder": [2, 4, 5, 1, 3],
            "explanation": "2（少雨国家科学家不断寻找增水方法）→ 4（One method... 海水淡化）→ 5（Another method... 拖运冰山）→ 1（According to this method 具体解释如何从南极拖运冰山）→ 3（末句 Thesis：虽然该计划有潜力，但有若干实际问题亟待解决）。"
        }
    ]

    return {
        "id": "part4",
        "code": "Part IV",
        "title": "Introductory Paragraphs",
        "zhTitle": "引言段逻辑排序",
        "weight": "20%",
        "examSpec": "共 4 小题，每小题 5 分，共 20 分",
        "directions": "Read each of the following sets of sentences and put them in a logical order to form introductory paragraphs.",
        "tips": [
            "铁律 1 — 先锁最后一句（Thesis Statement）：引言段最后一句永远是点明全文结构或核心论点的句子（常含 four ingredients / five stages / several factors / four main methods / four ways / this story illustrates...）。",
            "铁律 2 — 再锁第一句（Hook / 最宽泛背景或最早时间）：漏斗式找最宽泛的大背景；故事/历史式找最早的时间点与人物出场（如 On November 14, 1963... / In 1620... / Mr. X went to Mexico...）。",
            "铁律 3 — 中间靠“代词 + 指代词 + 顶针词”咬合：this sensory bombardment 必接 senses；the occasion 必接新设备抵达；According to this method 必接 Another method。"
        ],
        "paragraphs": paragraphs
    }


def build_part5(missions):
    """Part V: Paraphrasing (A-D) and Summarizing (150-200 words + citation) - 40%."""
    # Map textbook paraphrase-practice-1 labels to exact exam letters A/B/C/D
    label_to_letter = {
        "Too sim.": "A",
        "Inc./Inacc.": "B",
        "No cit.": "C",
        "Best": "D"
    }
    m_p1 = missions["paraphrase-practice-1"]
    paraphrase_sets = []
    grouped = {}
    for it in m_p1["items"]:
        # id format: paraphrase-practice-1-1-a
        parts = it["id"].split("-")
        gnum = parts[3]
        grouped.setdefault(gnum, []).append(it)

    for gnum in sorted(grouped.keys()):
        items = grouped[gnum]
        passage = items[0]["passage"]
        questions = []
        for idx, it in enumerate(items, start=1):
            clean_prompt = it["prompt"].split("：", 1)[-1].strip()
            questions.append({
                "id": f"p5-mars-{gnum}-{idx}",
                "number": f"{gnum}.{idx}",
                "paraphrase": clean_prompt,
                "answer": label_to_letter[it["answer"]],
                "explanation": it["explanation"]
            })
        paraphrase_sets.append({
            "id": f"mars-passage-{gnum}",
            "title": f"教材原题组 {gnum} · Manned Mars Flight（Practice 1 Passage {gnum}，p.130–132）",
            "badge": "教材必刷原题",
            "original": passage,
            "questions": questions
        })

    # Add a 5-question exam-exact set modeled on the 2025 Sustainability paper (demonstrating repeated letters!)
    paraphrase_sets.append({
        "id": "sustainability-2025-paraphrase",
        "title": "真题同源仿真组 · Why We Struggle with Sustainability（5题 · 含重复选项实战）",
        "badge": "25年真题配套5题仿真",
        "original": (
            "Source: “Why We Struggle with Sustainability: An Evolutionary View” (No author given).\n\n"
            "1. “This failure is not just because we lack technology or political power. Instead, it comes from a deep conflict between the needs of the planet and the biological instincts of human nature.”\n"
            "2. “Consequently, we have inherited a brain designed for a world of hunger, yet we now live in a world of industrial abundance.”\n"
            "3. “When these two games clash, our desire for immediate status almost always wins against the long-term logic of saving the planet.”\n"
            "4. “Traditional environmentalists often argue that we can change human behavior through education or moral pressure.”\n"
            "5. “Therefore, the solution is not to suppress these instincts, but to redirect them. We must redesign the game so that sustainable behavior helps us win the status game.”"
        ),
        "questions": [
            {
                "id": "p5-sus-1",
                "number": "1",
                "originalSentence": "This failure is not just because we lack technology or political power. Instead, it comes from a deep conflict between the needs of the planet and the biological instincts of human nature.",
                "paraphrase": "Humanity’s inability to achieve sustainability stems not merely from technological or political limitations, but from a fundamental clash between planetary survival and innate human drives.",
                "answer": "C",
                "explanation": "句式和词汇已彻底重组且语义准确，但句末没有任何文内引用（缺少 (\"Why We Struggle\")），直接选 C. No in-text citation！"
            },
            {
                "id": "p5-sus-2",
                "number": "2",
                "originalSentence": "Consequently, we have inherited a brain designed for a world of hunger, yet we now live in a world of industrial abundance.",
                "paraphrase": "Therefore, humans have received a mind built for an environment of starvation, but today we reside in an era of industrial plenty (\"Why We Struggle\").",
                "answer": "A",
                "explanation": "虽然加了无作者短标题引用，但整句完全照搬原句的“Therefore/Consequently, we have [verb] a [noun] [participle] for a world of..., yet/but we now live in...”语法骨架，只是逐词替换同义词（patchwriting），选 A. Too similar to the original。"
            },
            {
                "id": "p5-sus-3",
                "number": "3",
                "originalSentence": "When these two games clash, our desire for immediate status almost always wins against the long-term logic of saving the planet.",
                "paraphrase": "Whenever short-term status competition conflicts with environmental protection, people never choose long-term planetary survival over immediate prestige (\"Why We Struggle\").",
                "answer": "B",
                "explanation": "原文是 almost always wins（几乎总是占上风），改写句夸大成了绝对化的 never choose（永远不会选择），改变了原文程度范围，选 B. Inaccurate or incomplete information。"
            },
            {
                "id": "p5-sus-4",
                "number": "4",
                "originalSentence": "Traditional environmentalists often argue that we can change human behavior through education or moral pressure.",
                "paraphrase": "Conventional advocates for the environment frequently assume that public education or ethical persuasion is sufficient to alter how people act (\"Why We Struggle\").",
                "answer": "D",
                "explanation": "结构重组自然、保留了 often/frequently 的频率语气与教育/道德压力两个要素，且带规范无作者文内引用 (\"Why We Struggle\")，选 D. Best paraphrase。"
            },
            {
                "id": "p5-sus-5",
                "number": "5",
                "originalSentence": "Therefore, the solution is not to suppress these instincts, but to redirect them. We must redesign the game so that sustainable behavior helps us win the status game.",
                "paraphrase": "To solve the environmental crisis, society must overcome and eliminate its evolutionary desire for social status through better policies (\"Why We Struggle\").",
                "answer": "B",
                "explanation": "与原意完全相反！原文强调不能压制（not to suppress）而要引导转化（redirect），让环保行为带来高社会地位；改写说要消除（eliminate）地位欲望，选 B（演示真题 A letter may be used more than once）。"
            }
        ]
    })

    # Summary tasks (150-200 words + citation)
    m_p5 = missions["paraphrase-practice-5"]
    m_movies = missions["essay-reading-movies"]
    movies_passage = m_movies["items"][0]["passage"]

    sustainability_passage = (
        "Why We Struggle with Sustainability: An Evolutionary View\n\n"
        "The world is currently trying to win a difficult challenge known as the “Sustainability Game.” "
        "The goal is simple: we need to stabilize the population and reduce our consumption so that the planet can survive. "
        "However, despite years of scientific warnings and global agreements, humanity is failing to reach these goals. "
        "This failure is not just because we lack technology or political power. Instead, it comes from a deep conflict between "
        "the needs of the planet and the biological instincts of human nature. To succeed, we must stop fighting our biology and start working with it.\n\n"
        "The main obstacle to sustainability is our evolutionary history. For 99% of human existence, our ancestors lived in a world "
        "where food and resources were scarce. Survival depended on grabbing resources immediately. Therefore, evolution favored people "
        "with a strong “tendency to consume.” The individuals who used the most energy were the ones who survived and had children, "
        "passing these traits down to us. Consequently, we have inherited a brain designed for a world of hunger, yet we now live in a world "
        "of industrial abundance. This creates a biological conflict: asking people to voluntarily buy less goes against millions of years of programming.\n\n"
        "This biological instinct appears in what we can call the “Primacy Game”—the competition for social status and attention. "
        "The Primacy Game is emotional and immediate; it rewards us for showing off wealth and success. In contrast, the Sustainability Game "
        "is logical and abstract. It requires us to make sacrifices now for a benefit we might not see for fifty years. When these two games clash, "
        "our desire for immediate status almost always wins against the long-term logic of saving the planet. We are biologically “wired” to care "
        "more about looking successful today than surviving tomorrow.\n\n"
        "Traditional environmentalists often argue that we can change human behavior through education or moral pressure. They assume that if people "
        "understand the science, they will logically choose to consume less. However, this approach is flawed because it fights against human nature. "
        "Asking people to consume less often feels like asking them to lower their social status. History shows that strategies based on guilt—framing "
        "sustainability as a “tax” or a restriction—create resistance. As long as “green” behavior feels like a punishment or a loss of comfort, most people will not do it.\n\n"
        "In conclusion, the fight for sustainability is actually a fight against our own evolutionary history. We cannot simply wish away our desire "
        "to consume or our need for social status. Therefore, the solution is not to suppress these instincts, but to redirect them. We must redesign "
        "the game so that sustainable behavior helps us win the status game. We need products where being “green” signals high status—just as driving "
        "a high-performance electric car has become a symbol of prestige rather than sacrifice. Only by using the power of human nature, rather than "
        "fighting against it, can we hope to win the sustainability challenge."
    )

    summary_tasks = [
        {
            "id": "sum-2025-sustainability",
            "title": "2025博士期末真题 · Why We Struggle with Sustainability: An Evolutionary View",
            "badge": "2025真题原卷（必练首选）",
            "citationType": "no-author",
            "expectedCitations": ["\"Why We Struggle\"", "“Why We Struggle”", "\"Why We Struggle with Sustainability\"", "“Why We Struggle with Sustainability”"],
            "citationHint": "本文无作者姓名！按教材 Chapter 8 规范，句末句号前用括号+引号标注缩短题名：(\"Why We Struggle\").",
            "wordRange": [150, 200],
            "passage": sustainability_passage,
            "keyPoints": [
                "核心矛盾（第1段）：人类未能实现人口稳定与减量消费的可持续目标，根源不仅在于技术或政治不足，而在于地球生存需求与人类生物本能的深层冲突。",
                "进化成因（第2段）：人类99%的进化史处于资源匮乏环境，自然选择奖励立刻攫取与高能耗特征，使适应饥饿的大脑在现代工业丰裕社会中难以自愿节制消费。",
                "两种博弈冲突（第3段）：追求即时社会地位与炫耀财富的情感化本能（Primacy Game），总是压倒需要当下牺牲以换取长远抽象利益的可持续逻辑。",
                "传统环保为何失效（第4段）：单纯依靠科学教育、道德施压或内疚感违背人性，因为减少消费会被视为降低社会地位与惩罚，从而引发抵触。",
                "解决之道（第5段）：不应压制本能而应加以引导转化——重新设计环保产品（如高性能电动车）使其成为高社会地位的象征，顺应人性来赢得可持续挑战。"
            ],
            "modelSummary": (
                "Humanity continues to fall short of global sustainability goals—stabilizing population and reducing consumption—"
                "not merely from insufficient technology or political will, but because planetary survival conflicts with evolved human biology. "
                "Throughout nearly all of human history, severe resource scarcity meant that natural selection favored individuals who consumed "
                "energy and resources immediately. Living in modern industrial abundance with brains adapted for scarcity makes voluntary restraint "
                "clash with millions of years of evolutionary programming. Specifically, humans prioritize immediate, emotional competition for social "
                "status and visible wealth over abstract, long-term sacrifices whose environmental benefits lie decades away. Consequently, conventional "
                "environmental approaches relying on scientific education, moral pressure, or guilt prove ineffective, since people experience reduced "
                "consumption as a punishment and a loss of social standing. Rather than suppressing innate desires for consumption and prestige, "
                "effective solutions must redirect them by designing sustainable products—such as high-performance electric vehicles—that confer high "
                "social status, thereby working with human nature instead of against it (\"Why We Struggle\")."
            )
        },
        {
            "id": "sum-600w-movies",
            "title": "600词科普仿真 · At the Movies: Seating Choice Can Tell a Lot about a Person",
            "badge": "教材 p.79 科普长文（契合600-800词考纲）",
            "citationType": "no-author",
            "expectedCitations": ["\"At the Movies\"", "“At the Movies”", "\"You Are Where You Sit\"", "“You Are Where You Sit”"],
            "citationHint": "教材未署记者姓名，句末句号前按无作者文章标注标题：(\"At the Movies\"). 或 (\"You Are Where You Sit\").",
            "wordRange": [150, 200],
            "passage": movies_passage,
            "keyPoints": [
                "研究主题：英国 Odeon 影院委托心理学家 Donna Dawson 开展研究，指出观众在电影院的座位选择能够反映其性格特征。",
                "四类座位人群（过道型与中间型）：喜欢坐过道（如 Centeno）的人独立、重视个人空间但偏内向；坐正中间的人自信、果断、善于交际。",
                "四类座位人群（前排型与后排型）：坐前排者外向大胆、追求沉浸刺激；坐后排角落者谨慎敏感、习惯观察全局并保持距离。",
                "研究依据与结论：该分类基于对观影习惯与心理动机的观察，说明日常无意识的选座偏好与个人社交和情绪风格密切相关。"
            ],
            "modelSummary": (
                "A study commissioned by the British cinema chain Odeon and conducted by psychologist Donna Dawson suggests that moviegoers’ "
                "seating preferences reveal distinct aspects of their personalities. Rather than choosing seats purely by chance, audiences gravitate "
                "toward locations that match their psychological comfort zones, allowing Dawson to classify viewers into four main personality types. "
                "First, people who sit in the middle of the theater tend to be confident, decisive, and sociable individuals who adapt comfortably to "
                "others. Second, front-row viewers are bold, outgoing thrill-seekers eager to immerse themselves fully in the action on screen. In contrast, "
                "those selecting the back row are cautious, reserved observers who prefer emotional distance and a broad view of their surroundings before "
                "engaging. Finally, aisle sitters value personal freedom and an easy exit; although often detached or solitary, they remain considerate of "
                "others’ space. Overall, the findings indicate that an everyday habit like picking a cinema seat reflects how individuals manage social "
                "interaction and stimulation (\"At the Movies\")."
            )
        },
        {
            "id": "sum-textbook-empire",
            "title": "教材原题（无作者引用示范）· “A world empire by other means”",
            "badge": "Chapter 8 Practice 5 Passage 2（p.139）",
            "citationType": "no-author",
            "expectedCitations": ["\"World Empire\"", "“World Empire”", "\"A World Empire\"", "“A World Empire”", "\"A world empire by other means\"", "“A world empire by other means”"],
            "citationHint": "教材明确注明 The author’s name is not given（发表于 The Economist）。句末引用缩短题名：(\"World Empire\").",
            "wordRange": [100, 180],
            "passage": m_p5["items"][1]["passage"],
            "keyPoints": [
                "全球普及规模：英语已在商业、政治、外交、科技与流行文化中广泛通行，母语者、二语者与学习者众多，并被预测到2050年进一步覆盖世界近半人口。",
                "转折核心：国际上的巨大成功并不意味着英语是一门容易精通的语言。",
                "难点表现：不规则语法变化、拼写与发音不一致、繁多的地区变体以及细微的语义差别，甚至会让母语者感到棘手。"
            ],
            "modelSummary": (
                "Published in The Economist in 2001, the article examines the paradox between the global dominance of English and the difficulty "
                "of mastering it. English has spread across every continent as a leading medium for international business, diplomacy, science, "
                "popular entertainment, and online communication, with hundreds of millions of native and second-language speakers and projections "
                "made at the time suggesting that nearly half of the global population would speak some English by 2050. Despite this remarkable reach, "
                "however, the language is far from simple to learn well. Learners and even native speakers face persistent obstacles, including unpredictable "
                "spelling and pronunciation, irregular grammatical forms, diverse regional varieties, and vast vocabularies whose meanings shift subtly "
                "across contexts. Thus, while English functions effectively as an accessible global lingua franca, achieving true mastery of its nuances "
                "remains an arduous task (\"World Empire\")."
            )
        },
        {
            "id": "sum-textbook-schmid",
            "title": "教材原题（有作者引用示范）· Multilingual Future of English (Randolph E. Schmid)",
            "badge": "Chapter 8 Practice 5 Passage 1（p.138）",
            "citationType": "author",
            "expectedCitations": ["(Schmid)", "(Schmid, 2004)"],
            "citationHint": "原文明确给出作者 Randolph E. Schmid（在线新闻无页码）。按教材规范句末写：(Schmid). 若按 APA 写 (Schmid, 2004). 亦可。",
            "wordRange": [100, 180],
            "passage": m_p5["items"][0]["passage"],
            "keyPoints": [
                "核心结论：Schmid 报道的 2004 年研究指出，英语虽仍将是重要的国际语言，但未来将呈现多语并存格局，而非英语一家独大。",
                "支撑趋势：非英语网站快速增长、部分群体对英语文化霸权产生抵触，削弱了英语的排他性优势。",
                "区域与二语动态：英语作为第二语言依然强势，但人口与经济变化正推动亚洲部分地区对普通话（Mandarin）等语言的需求上升。"
            ],
            "modelSummary": (
                "In a 2004 Associated Press report on research by David Graddol, Randolph E. Schmid explains that although English would remain "
                "vital internationally, it was unlikely to monopolize global communication in an increasingly multilingual world. Demographic shifts, "
                "rapid expansion of non-English content on the Internet, and cultural resistance to perceived English dominance were all reducing the "
                "likelihood of a single universal tongue. Rather than displacing other major languages, English was shifting primarily toward a "
                "second-language role alongside regional powerhouses such as Spanish, Arabic, Hindi-Urdu, and Chinese. In particular, growing economic "
                "activity in Asia was expected to raise employers’ demand for Mandarin speakers beyond China. Overall, the study concluded that future "
                "global society would rely on multilingualism, requiring native English speakers to adapt rather than assume everyone else would speak "
                "only English (Schmid)."
            )
        }
    ]

    return {
        "id": "part5",
        "code": "Part V",
        "title": "Paraphrasing and Summarizing",
        "zhTitle": "改写判别 + 150–200词摘要写作",
        "weight": "40%",
        "examSpec": "共 2 小题（5 道改写类型选择 + 1 篇 150–200 词科普文摘要），共 40 分",
        "directions1": "1. Below are five sentences taken from the passage. Each one is followed by a paraphrase. Decide which of the four types (A–D) best describes each paraphrase. A letter may be used more than once.",
        "directions2": "2. Read the passage again and write a summary of 150–200 words. Remember to: 1) use your own words without changing the original meaning; 2) add an in-text citation at the end of the summary.",
        "options": [
            {"value": "A", "label": "A. Too similar to the original（照搬原句骨架/仅换同义词）"},
            {"value": "B", "label": "B. Inaccurate or incomplete information（篡改程度/因果或漏关键信息）"},
            {"value": "C", "label": "C. No in-text citation（缺少文内作者/标题引用）"},
            {"value": "D", "label": "D. Best paraphrase（句式重组 + 原意准确 + 引用规范）"}
        ],
        "tips": [
            "第1题三步秒杀：① 先看有没有括号引用/具体出处，没有直接选 C！② 再比对情态动词与范围词（may→will、almost always→never、漏半句），不对选 B！③ 最后看句式词序，跟原句一个模子刻出来的选 A，重组自然的选 D（注意字母可重复出现！）。",
            "第2题摘要两条红线：① 词数严格控制在 150–200 词（5 段科普文每段提炼 1–2 句主干，砍掉具体例子和比喻修辞，刚好 165–180 词）；② 句末句号前必加文内引用！",
            "文末引用防坑：如果考卷像 25 年真题那样没给作者姓名、只有文章标题，千万别编造作者，在最后一句句号前写 (\"标题前两三个实词\"). 例如 (\"Why We Struggle\").；如果有作者则写 (AuthorLastName). 或 (Author, Year).。"
        ],
        "paraphraseSets": paraphrase_sets,
        "summaryTasks": summary_tasks
    }


def strip_zh_spoilers(text):
    return re.sub(r"（(?:注：|残缺|缺主|缺系|只有名词)[^）]*）\s*$", "", text).strip()


def apply_translations(sprint):
    zh_path = ROOT / "tools" / "exam-sprint-zh.json"
    zh = json.loads(zh_path.read_text(encoding="utf-8"))
    detail_path = ROOT / "tools" / "exam-sprint-detail.json"
    det = json.loads(detail_path.read_text(encoding="utf-8"))
    recite_path = ROOT / "tools" / "exam-sprint-recite.json"
    rec = json.loads(recite_path.read_text(encoding="utf-8"))

    sprint["reciteOverview"] = rec["overviewTips"]
    sprint["reciteGuides"] = rec["partGuides"]

    for it in sprint["parts"][0]["items"]:
        it["translation"] = zh["part1"][it["id"]]
        it["cleanZh"] = strip_zh_spoilers(it["translation"])
        d = det["part1"][it["id"]]
        it["explanation"] = d["detail"]
        it["vocab"] = d["vocab"]
        r = rec["part1"][it["id"]]
        it["anchor"] = r["anchor"]
        it["cue"] = r["cue"]
        it["star"] = bool(r.get("star"))

    for it in sprint["parts"][1]["items"]:
        it["translation"] = zh["part2"][it["id"]]
        it["cleanZh"] = strip_zh_spoilers(it["translation"])
        d = det["part2"][it["id"]]
        it["explanation"] = d["detail"]
        it["vocab"] = d["vocab"]
        r = rec["part2"][it["id"]]
        it["group"] = r["group"]
        it["anchor"] = r["anchor"]
        it["cue"] = r["cue"]
        it["star"] = bool(r.get("star"))

    for p in sprint["parts"][2]["passages"]:
        p["translation"] = zh["part3"][p["id"]]
        p["cleanZh"] = re.sub(r"（[A-Za-z][A-Za-z ]*）", "", p["translation"])
        p["vocab"] = det["part3"][p["id"]]["vocab"]
        r = rec["part3"][p["id"]]
        p["storyChain"] = r["storyChain"]
        p["caseRule"] = r["caseRule"]
        p["star"] = bool(r.get("star"))

    for para in sprint["parts"][3]["paragraphs"]:
        para["translation"] = zh["part4"][para["id"]]
        para["cleanZh"] = para["translation"]
        para["vocab"] = det["part4"][para["id"]]["vocab"]
        r = rec["part4"][para["id"]]
        para["mnemonic"] = r["mnemonic"]
        para["hookTip"] = r["hookTip"]
        para["thesisTip"] = r["thesisTip"]
        para["chainTip"] = r["chainTip"]
        para["star"] = bool(r.get("star"))
        for s in para["sentences"]:
            sr = r["sentences"][str(s["num"])]
            s["zh"] = sr["zh"]
            s["anchor"] = sr["anchor"]

    for s in sprint["parts"][4]["paraphraseSets"]:
        s["originalZh"] = zh["part5a_originals"][s["id"]]
        for q in s["questions"]:
            q["translation"] = zh["part5a"][q["id"]]
            q["cleanZh"] = strip_zh_spoilers(q["translation"])
            d = det["part5a"][q["id"]]
            q["explanation"] = d["detail"]
            q["vocab"] = d["vocab"]
            r = rec["part5a"][q["id"]]
            q["anchor"] = r["anchor"]
            q["cue"] = r["cue"]
            q["star"] = bool(r.get("star"))

    for t in sprint["parts"][4]["summaryTasks"]:
        t["modelSummaryZh"] = zh["part5b_model_zh"][t["id"]]
        t["vocab"] = det["part5b_vocab"][t["id"]]
        r = rec["part5b"][t["id"]]
        t["star"] = bool(r.get("star"))
        t["structureFormula"] = r["structureFormula"]
        t["sentencePairs"] = r["sentencePairs"]



def main():
    _, missions = load_core()
    sprint = {
        "examTitle": "暨南大学博士《第一外语》期末闭卷冲刺专练",
        "examDate": "2027-01-03",
        "totalPoints": 100,
        "scopeSummary": "精准对齐《2026博士期末考试题型》（15% + 15% + 10% + 20% + 40% = 100分）。已过滤不考的听力、词汇题、单句改错和自由议论文，集中全书候选原句、原段与2025真题。",
        "parts": [
            build_part1(missions),
            build_part2(missions),
            build_part3(),
            build_part4(),
            build_part5(missions)
        ]
    }
    apply_translations(sprint)
    OUT_PATH.write_text(json.dumps(sprint, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    counts = {
        "part1_items": len(sprint["parts"][0]["items"]),
        "part2_items": len(sprint["parts"][1]["items"]),
        "part3_passages": len(sprint["parts"][2]["passages"]),
        "part3_blanks": sum(sum(1 for s in p["segments"] if isinstance(s, dict)) for p in sprint["parts"][2]["passages"]),
        "part4_paragraphs": len(sprint["parts"][3]["paragraphs"]),
        "part5_paraphrase_items": sum(len(s["questions"]) for s in sprint["parts"][4]["paraphraseSets"]),
        "part5_summary_tasks": len(sprint["parts"][4]["summaryTasks"]),
    }
    print(json.dumps(counts, indent=2))


if __name__ == "__main__":
    main()
