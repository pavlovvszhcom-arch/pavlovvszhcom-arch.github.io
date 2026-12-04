Обновление сайта centropolis/:
1. В PlanRadar выполнить fetch_planradar.js (javascript_tool), затем вернуть window._out — результат сохраняется в файл (JSON-массив [{type,text}]).
2. python3 tools/build.py <файл> centropolis/index.html ГГГГ-ММ-ДД
3. Проверить вывод (254 квартиры), commit, push.
Список готовности из 1С — константа G1C в index.html (обновляется вручную/задачей «Статус квартир в УДС»).
