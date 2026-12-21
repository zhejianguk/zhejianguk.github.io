#!/usr/bin/env python3
"""Copy the paper list of publications.html into zh/publications.html.

The Chinese page keeps its own heading, introduction and filter; only the
paper count, the year navigation and the list itself come from the English
page. Papers stay in English. Theme tags, counts and award notes are put into
Chinese here.

Run after every change to publications.html:

    python3 _sync_zh_publications.py

The file name starts with an underscore so that GitHub Pages does not publish it.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
EN = ROOT / 'publications.html'
ZH = ROOT / 'zh' / 'publications.html'

THEMES = {'het': '异构并行架构', 'uarch': '高性能微架构', 'agile': '敏捷设计与验证'}

# Award and note badges under a paper. A badge that is not listed here stays
# in English, and the script says so.
BADGES = {
    'Best Paper Award': '最佳论文奖',
    'Best Paper Candidate': '最佳论文提名',
    'Best Paper Award &mdash; well done, Xiangfeng!': '最佳论文奖——干得漂亮，Xiangfeng！',
    'First paper by my first student &mdash; congratulations, Jiapeng!': '我的第一位学生的第一篇论文——祝贺 Jiapeng！',
    'First work supervised at Southeast University &mdash; great job, Ke, Jialin and Yuchen!':
        '我在东南大学指导的第一项工作——Ke、Jialin、Yuchen，干得漂亮！',
    'First work supervised by me &mdash; good job, Renshuang!': '我指导的第一项工作——Renshuang，好样的！',
}


def main():
    en = EN.read_text(encoding='utf-8')
    zh = ZH.read_text(encoding='utf-8')
    warnings = []

    nav = re.search(r'    <nav class="year-nav".*?</nav>\n', en, re.S)
    blocks = re.search(r'    <!-- =+ \d{4} =+ -->\n    <section class="year-block".*</section>\n(?=\s*<!-- =+ Footer)',
                       en, re.S)
    if not nav or not blocks:
        sys.exit('publications.html: the year navigation or the list was not found')
    listing = nav.group(0) + '\n' + blocks.group(0)

    listing = listing.replace('aria-label="Jump to year"', 'aria-label="按年份跳转"')
    listing = listing.replace('<span class="year-nav__label">Years</span>', '<span class="year-nav__label">年份</span>')
    listing = re.sub(r'(<span class="count" data-count>)(\d+) papers?(</span>)', r'\1\2 篇\3', listing)
    listing = listing.replace('<ol class="pubs">', '<ol class="pubs" lang="en">')

    def tag(m):
        return f'<a class="tag tag--{m.group(1)}" lang="zh-CN" href="{m.group(2)}">{THEMES[m.group(1)]}</a>'
    listing = re.sub(r'<a class="tag tag--(het|uarch|agile)" href="([^"]*)">[^<]*</a>', tag, listing)

    def badge(m):
        text = m.group(3)
        if text not in BADGES:
            warnings.append(f'badge left in English: {text}')
            return m.group(0)
        return f'{m.group(1)} lang="zh-CN">{m.group(2)}{BADGES[text]}</span>'
    listing = re.sub(r'(<span class="pub__badge[^"]*")>(<svg.*?</svg>)([^<]*)</span>', badge, listing)

    for link in set(re.findall(r'(?:href|src)="(\.{1,2}/[^"]*)"', listing)):
        if not link.startswith('./research.html'):
            warnings.append(f'relative link may not work from zh/: {link}')

    papers = len(re.findall(r'<li class="pub"', listing))
    years = sorted(int(y) for y in re.findall(r'<section class="year-block" id="y(\d{4})"', listing))
    count = f'{papers} 篇论文 &middot; {years[0]}&ndash;{years[-1]}'

    zh, n1 = re.subn(r'(<!-- PUB:COUNT -->).*?(<!-- /PUB:COUNT -->)', lambda m: m.group(1) + count + m.group(2), zh, flags=re.S)
    zh, n2 = re.subn(r'(    <!-- PUB:LIST.*?-->\n).*?(    <!-- /PUB:LIST -->)',
                     lambda m: m.group(1) + listing + m.group(2), zh, flags=re.S)
    if n1 != 1 or n2 != 1:
        sys.exit('zh/publications.html: the PUB:COUNT or PUB:LIST markers were not found')

    ZH.write_text(zh, encoding='utf-8')
    print(f'zh/publications.html: {papers} papers, {years[0]}-{years[-1]}')
    for w in warnings:
        print('warning:', w)


if __name__ == '__main__':
    main()
