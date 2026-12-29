"""Zeichnet die beiden Manga-Avatare (Erna, Helga) und trägt sie in avatare.js ein. Eigene, frei erfundene Figuren.
Aufruf: python3 quellen/manga-avatare-erzeugen.py avatare.js"""
import json, sys

T = '#17111a'


def figur(k, haar, glanz, tief, iris, glas1, glas2, grund, jacke, kragen, spiegel=False, locke=''):
    auge = lambda s: f'''<g transform="translate(490 0) scale({s} 1)"><g transform="translate(-10 -118) scale(1.14 1.27)">
<path d="M34 436C56 408 104 400 142 418L150 408 148 428C146 450 128 462 100 464 70 466 44 458 34 436Z" fill="#fff"/>
<ellipse cx="90" cy="434" rx="25" ry="29" fill="{iris}"/><ellipse cx="90" cy="438" rx="12" ry="16" fill="{T}"/>
<path d="M60 414H124V426C104 420 80 420 60 428Z" fill="{T}" opacity=".55"/>
<path d="M28 442C46 408 100 392 144 412L164 396C160 412 154 424 146 432 120 414 66 412 28 442Z" fill="{T}"/>
<path d="M52 460C74 470 112 470 134 454" stroke="{T}" stroke-width="4"/>
<ellipse cx="{90 + s * 9}" cy="422" rx="9" ry="10" fill="#fff"/><circle cx="{90 - s * 10}" cy="448" r="5" fill="#fff" opacity=".9"/><path d="M144 412L172 384 158 414ZM138 404L156 378 150 408Z" fill="{T}"/></g>
<path d="M22 384C62 352 116 330 176 334 130 346 70 366 32 396Z" fill="{tief}" stroke="{T}" stroke-width="4"/></g>'''
    g = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 980" fill="none" stroke-linecap="round" stroke-linejoin="round"><defs>
<radialGradient id="{k}b" cx=".5" cy=".4" r=".7"><stop stop-color="{grund[0]}"/><stop offset="1" stop-color="{grund[1]}"/></radialGradient>
<pattern id="{k}p" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="13" cy="13" r="6" fill="#fff" opacity=".13"/></pattern>
<pattern id="{k}s" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="6" cy="6" r="3.7" fill="#b8624f"/></pattern>
<linearGradient id="{k}h" x1="0" y1="0" x2="0" y2="1"><stop stop-color="{haar}"/><stop offset="1" stop-color="{tief}"/></linearGradient>
<linearGradient id="{k}g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{glas1}" stop-opacity=".95"/><stop offset="1" stop-color="{glas2}" stop-opacity=".8"/></linearGradient>
<linearGradient id="{k}w" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffc04a"/><stop offset="1" stop-color="#b4500c"/></linearGradient></defs>
<rect width="980" height="980" fill="url(#{k}b)"/><rect width="980" height="980" fill="url(#{k}p)"/>
<g{' transform="translate(980 0) scale(-1 1)"' if spiegel else ''} ><g transform="translate(-78 -62) scale(1.16)">
<path d="M262 330C214 440 226 560 176 660 236 668 290 640 318 600L664 600C694 640 748 668 806 656 752 560 770 440 720 330Z" fill="{tief}" stroke="{T}" stroke-width="9"/>
<path d="M392 640 384 790H600L590 640Z" fill="#eeb598" stroke="{T}" stroke-width="8"/><path d="M394 650C430 712 540 720 588 650L592 730C530 770 440 764 388 726Z" fill="url(#{k}s)" opacity=".8"/>
<path d="M60 990C76 868 170 812 372 770L490 880 612 770C814 812 904 868 922 990Z" fill="{jacke}" stroke="{T}" stroke-width="9"/>
<path d="M372 726C430 768 552 768 610 726L626 806C560 858 424 858 356 806Z" fill="{kragen}" stroke="{T}" stroke-width="8"/><path d="M366 772C430 812 552 812 618 772" stroke="{T}" stroke-width="4" opacity=".6"/>
<path d="M356 780 268 822 330 880 300 912 430 990H480ZM626 780 712 822 652 880 682 912 552 990H500Z" fill="{jacke}" stroke="{T}" stroke-width="8"/><path d="M340 800 296 824 350 878M642 800 684 824 632 878" stroke="#fff" stroke-width="5" opacity=".28"/>
<path d="M314 330C300 420 308 500 330 566 356 630 430 690 490 704 550 690 624 630 650 566 672 500 680 420 666 330 620 220 360 220 314 330Z" fill="#ffd9bf" stroke="{T}" stroke-width="9"/>
<path d="M318 470C322 520 330 560 344 588 376 640 440 684 490 700 450 660 380 610 356 540Z" fill="url(#{k}s)" opacity=".55"/>
{auge(1)}{auge(-1)}
<path d="M494 562 480 578 496 584" stroke="{T}" stroke-width="5"/><path d="M500 520 512 574 496 566Z" fill="#fff" opacity=".7"/>
<path d="M322 484 356 488M624 488 660 482M462 494C478 480 502 480 518 494" stroke="#2a2026" stroke-width="11"/>
<path d="M354 482H466C472 530 452 562 408 562 366 562 350 530 354 482ZM514 482H626C630 530 614 562 572 562 528 562 508 530 514 482Z" fill="url(#{k}g)" stroke="#2a2026" stroke-width="10"/>
<path d="M376 494 408 494 384 540 368 526ZM422 494H436L404 548 394 546ZM536 494 568 494 544 540 528 526ZM582 494H596L564 548 554 546Z" fill="#fff" opacity=".5"/>
<path d="M436 622C462 612 476 612 490 618 504 612 520 612 546 620 524 646 456 648 436 622Z" fill="#b83a3f" stroke="{T}" stroke-width="5"/><path d="M430 622C466 630 516 630 552 618" stroke="{T}" stroke-width="6"/><path d="M468 662C482 668 500 668 512 662" stroke="#b8624f" stroke-width="5"/>
<path d="M490 116C330 112 240 226 246 372 246 470 226 560 140 622 172 628 196 624 214 616 206 640 190 660 168 676 214 670 244 654 262 632 262 650 256 664 248 676 286 640 304 580 306 520 316 450 312 390 336 336 380 292 430 276 490 274 550 276 600 292 644 336 668 390 664 450 680 520 676 580 694 640 732 676 724 664 718 650 718 632 736 654 766 670 812 676 790 660 774 640 766 616 784 624 808 628 840 622 754 560 734 470 734 372 740 226 650 112 490 116Z" fill="url(#{k}h)" stroke="{T}" stroke-width="9"/>
<path d="M490 262C484 220 480 180 484 136M432 270C408 226 400 190 408 146M380 294C340 250 326 214 332 180M548 270C572 226 580 190 572 146M600 294C640 250 654 214 648 180M282 560C294 460 280 390 306 322M698 560C686 460 700 390 674 322M250 600C268 520 262 440 268 380M730 600C712 520 718 440 712 380M458 268C446 224 440 190 446 140M522 268C534 224 540 190 534 140M356 312C312 280 292 260 284 236M624 312C668 280 688 260 696 236M406 282C372 236 362 204 368 162M574 282C608 236 618 204 612 162" stroke="{T}" stroke-width="5" opacity=".7"/>
<path d="M300 262C330 204 384 172 440 164 400 190 352 226 330 276ZM540 164C600 172 650 204 680 262L650 276C628 226 580 190 540 164ZM268 400C264 460 258 510 240 560 262 530 282 470 284 400Z" fill="{glanz}" opacity=".75"/><path d="M400 286C380 330 344 350 330 420 322 380 336 330 372 296ZM560 278C600 300 640 340 648 400 626 356 600 322 548 284Z" fill="{haar}" stroke="{T}" stroke-width="5"/>{locke}
<g transform="translate(980 0) scale(-1 1)"><path d="M536 618 652 676 646 690 530 632Z" fill="#fff" stroke="{T}" stroke-width="5"/><path d="M636 668 660 680 654 694 630 682Z" fill="#ff7a2a" stroke="{T}" stroke-width="4"/><path d="M664 672C716 600 640 560 708 480 762 416 700 360 752 270 742 360 800 410 742 490 690 566 756 600 664 672Z" fill="#fff" opacity=".62"/></g></g><g transform="translate(-6 -56) scale(.98)"><path d="M640 742H846L826 962H660Z" fill="{jacke}"/><path d="M640 742H846L826 962H660Z" fill="#fff" fill-opacity=".25"/><path d="M650 826H838L826 954H662Z" fill="url(#{k}w)"/><ellipse cx="744" cy="826" rx="94" ry="13" fill="#ffd98a"/>
<path d="M676 846 724 836 738 884 690 894ZM752 860 796 850 806 894 764 902Z" fill="#fff" opacity=".42"/>
<path d="M640 742H846L826 962H660Z" stroke="{T}" stroke-width="8"/><ellipse cx="743" cy="742" rx="103" ry="14" fill="#fff" fill-opacity=".3" stroke="{T}" stroke-width="6"/><path d="M664 764 676 930" stroke="#fff" stroke-width="9" opacity=".85"/>
<path d="M856 990C880 930 884 890 862 862 840 848 792 852 772 862 758 874 768 890 784 890L822 888C790 890 764 896 752 908 744 924 756 934 772 932L818 926C790 930 768 938 760 950 758 966 770 972 786 970L820 990Z" fill="#ffd9bf" stroke="{T}" stroke-width="7"/><path d="M772 866C764 872 766 882 776 882M754 912C750 920 756 926 766 925" stroke="#b83a3f" stroke-width="8"/><path d="M826 990 838 958 930 990 910 1090 820 1090Z" fill="{jacke}" stroke="{T}" stroke-width="8"/></g>
</g></svg>'''
    return g.replace('\n', '')


NEU = {
    2: figur('ma', '#7a4a34', '#d79a6c', '#3a2019', '#7a4a2a', '#e2202c', '#ff6a4a', ('#5a3a5e', '#1c1424'), '#2b2530', '#4a3f52'),
    3: figur('mb', '#f0cf86', '#fff3cc', '#a8752f', '#2f7f8e', '#f08a1c', '#ffc24a', ('#2f6a78', '#0f2430'), '#5a1f32', '#efe6da', True),
}
if __name__ == '__main__':
    text = open(sys.argv[1], encoding='utf-8').read()
    kopf, rest = text.split('window.AVATARE=', 1)
    liste = json.loads(rest.strip().rstrip(';'))
    for i, svg in NEU.items():
        liste[i]['svg'] = svg
    kopf = ('// Avatare: die ersten beiden Lorelei von Lisa Wischofsky (CC0 1.0), erzeugt mit DiceBear; '
            'die beiden Manga-Figuren sind eigene Zeichnungen (quellen/manga-avatare-erzeugen.py)\n')
    open(sys.argv[1], 'w', encoding='utf-8').write(kopf + 'window.AVATARE=' + json.dumps(liste, ensure_ascii=False) + ';\n')
