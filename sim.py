import json

files = ['game000.json', 'game001.json', 'game002.json', 'game003.json', 'game004.json']
base_path = '/home/ash/Documents/gooseflowtwo/apps/server/public/pragmatic/SweetBonanza/gs2c/common/v1/games-html5/games/vs/vs20fruitsw/mobile/game/'

full_text = ''
for f in files:
    with open(base_path + f, 'r') as file:
        full_text += file.read()

data = json.loads(full_text)

print("Parsed json successfully!")
game_root_json = data['resources'][0]['data']['root']
print("Number of GameObjects:", len(game_root_json))

mapIdToInstance = {}

for go_json in game_root_json:
    for comp in go_json.get('components', []):
        comp_id = comp.get('fileID')
        if comp_id:
            mapIdToInstance[comp_id] = comp
            comp['_gameObject'] = go_json

print("Map length:", len(mapIdToInstance))

def trace_transform(transform_id):
    trans = mapIdToInstance.get(transform_id)
    if not trans:
        print("TRANSFORM MISSING:", transform_id)
        return
        
    go = trans.get('_gameObject')
    if go:
        print("GameObject:", go.get('name', '???'))
        for comp in go.get('components', []):
            if comp.get('componentType') == 'LocalizationRoot':
                print(" -> FOUND LocalizationRoot!")
                return
                
    children = trans.get('serializableData', {}).get('children', [])
    for child in children:
        print(" -> Child Transform:", child.get('fileID'))
        trace_transform(child.get('fileID'))

print("Tracing Transform 4:")
trace_transform(4)

