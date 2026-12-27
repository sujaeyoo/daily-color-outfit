# 독립 웹 페이지 만들기: 스크립트를 한 파일에 넣어 저장소 첫 폴더의 index.html로 저장
import re,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
s=open('src/index.html',encoding='utf-8').read()
s=re.sub(r'<meta name="claude:search"[^>]*>','<meta name="description" content="오늘의 체감온도에 맞춰 남성 옷차림의 색, 종류, 소재를 매일 다르게 맞춰 주는 페이지">\n<meta name="theme-color" content="#1b1b1e">\n<meta name="apple-mobile-web-app-title" content="컬러 조합">\n<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'%3E%3Cpath fill=\'%234a4c53\' d=\'M0 0h16v32H0z\'/%3E%3Cpath fill=\'%23d1bc9d\' d=\'M16 0h16v32H16z\'/%3E%3C/svg%3E">',s)
def inline(m):
    js=open('src/'+m.group(1),encoding='utf-8').read(); js=re.sub(r"if \(typeof module.*\n?",'',js); assert '</script' not in js.lower()
    return '<script>\n'+js+'</script>'
s=re.sub(r'<script src="([a-z]+\.js)"></script>',inline,s); assert 'src="' not in s
open('index.html','w',encoding='utf-8').write(s); print(len(s.encode()),'bytes')
