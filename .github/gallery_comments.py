"""Mirror the latest public responses only. Never evaluate text from Discussions."""
import base64, json, os, re, subprocess

def gh(*args, data=None):
    raw = subprocess.check_output(['gh','api',*args],input=json.dumps(data).encode() if data else None)
    return json.loads(raw)

def pages(path, field, node=None):
    cursor=None
    while True:
        root='repository(owner:"backskin", name:"atomic-odyssey")' if not node else 'node(id:'+json.dumps(node)+'){ ... on '+node_type[path]
        query='query($cursor:String){'+root+'{'+path+'(first:50, after:$cursor){pageInfo{hasNextPage endCursor} nodes{'+field+'}}}}'+('}' if node else '')
        response=gh('graphql','--input','-',data={'query':query,'variables':{'cursor':cursor}})
        page=response['data']['node' if node else 'repository'][path]
        yield from page['nodes']
        if not page['pageInfo']['hasNextPage']:return
        cursor=page['pageInfo']['endCursor']

node_type={'comments':'Discussion','replies':'DiscussionComment'}
common='id author{login} createdAt bodyText'
responses=common+' isMinimized'
def entry(o):
    return [(o.get('author') or {}).get('login','ghost'),o['createdAt'],o['bodyText'][:1500]]

def collect():
    index={}
    for d in pages('discussions',common+' title number category{slug}'):
        match=re.match(r'^\[AO-([a-f0-9]{16})\]',d['title'])
        if not match or d['category']['slug']!='general':continue
        thread={'n':d['number'],'posts':[entry(d)]}
        for c in pages('comments',responses+' replies(first:1){totalCount}',d['id']):
            if c['isMinimized']:continue
            thread['posts'].append(entry(c))
            if c['replies']['totalCount']:
                for r in pages('replies',responses,c['id']):
                    if not r['isMinimized']:thread['posts'].append(entry(r))
        thread['posts']=thread['posts'][:1]+thread['posts'][1:][-30:]
        index.setdefault(match[1],[]).append(thread)
    return index

if __name__=='__main__':
    data=collect()
    content=base64.b64encode(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()).decode()
    print('Components:',len(data))
    if os.getenv('GITHUB_ACTIONS')=='true':
        path='repos/backskin/atomic-odyssey/contents/comments.json'
        old=gh(path+'?ref=gallery-comments')
        if content!=''.join(old['content'].split()):
            gh(path,'-X','PUT','--input','-',data={'branch':'gallery-comments','message':'Refresh gallery feedback','content':content,'sha':old['sha']})

