import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import base64,io
from PIL import Image,ImageDraw
from test_personal_live import household


def sign():
    image=Image.new('RGB',(400,240),'#ffffff'); ImageDraw.Draw(image).ellipse((140,60,260,180),fill='#4c7a34')
    out=io.BytesIO(); image.save(out,format='JPEG'); return base64.b64encode(out.getvalue()).decode('ascii')


async def test_admins_set_the_picture_of_a_store_and_everybody_sees_it(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    before=rt['data']['revision']
    assert not (await erna_calls('change',action='store_picture',name='REWE',image=sign()))['success']
    assert not (await alex_calls('change',action='store_picture',name='REWE',image='no picture'))['success'] and rt['data']['revision']==before
    saved=await alex_calls('change',action='store_picture',name='REWE',image=sign()); assert saved['success'],saved
    tag=saved['result']['store_pictures']['rewe']; assert len(tag)==12 and 'image' not in str(saved['result']['store_pictures'])
    read=await erna_calls('home',action='store_pictures',names=['rewe','aldi']); assert read['success'],read
    assert set(read['result']['items'])=={'rewe'} and read['result']['items']['rewe']['tag']==tag
    assert Image.open(io.BytesIO(base64.b64decode(read['result']['items']['rewe']['image']))).size==(192,114)
    assert not (await erna_calls('home',action='store_pictures',names='rewe'))['success']
    gone=await alex_calls('change',action='store_picture',name='REWE',image=''); assert gone['success'] and gone['result']['store_pictures']=={}
