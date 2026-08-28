"""演示数据：全部标记 demo，非正式资料；图片为空，待授权资源。"""

from app.database import SessionLocal
from app.models import Artifact, Heritage, Inheritor, Region

DEMO_SOURCE = "演示占位数据，待核验"
DEMO_LICENSE = "待授权"


def _upsert(db, model, item_id: str, **values):
    item = db.get(model, item_id)
    if item is None:
        item = model(id=item_id, **values)
        db.add(item)
    else:
        for key, value in values.items():
            setattr(item, key, value)
    return item


def seed():
    db = SessionLocal()
    # 仅演示用：把 10 个演示地区平铺到全国不同城市坐标，避免地图点位全部堆在 (0,0)。
    # 名称仍为演示占位；正式地区（如「浙江·良渚」）由内容团队录入后，省份匹配与高亮即生效。
    coords = [
        (116.405285, 39.904989),  # 北京
        (121.473701, 31.230416),  # 上海
        (120.155070, 30.274084),  # 杭州
        (118.796877, 32.060255),  # 南京
        (113.264385, 23.129112),  # 广州
        (104.066541, 30.572815),  # 成都
        (108.939770, 34.341574),  # 西安
        (114.305393, 30.593099),  # 武汉
        (103.834303, 36.061089),  # 兰州
        (102.832891, 24.880095),  # 昆明
    ]
    try:
        for i in range(10):
            number = i + 1
            lng, lat = coords[i % len(coords)]
            region = _upsert(
                db,
                Region,
                f"00000000-0000-4000-8000-{number:012d}",
                name=f"演示地区{number}",
                code=f"DEMO-{number:02d}",
                status="demo",
                source=DEMO_SOURCE,
                license=DEMO_LICENSE,
                description="仅用于开发演示，不代表正式资料。",
                longitude=lng,
                latitude=lat,
                level="待核验",
            )
            heritage = _upsert(
                db,
                Heritage,
                f"00000000-0000-4001-8000-{number:012d}",
                name=f"演示非遗项目{number}",
                category="演示/待核验",
                description="仅用于开发演示，不代表正式资料。",
                era="待核验",
                contemporary="仅用于开发演示，不代表正式资料。",
                cover_image=None,
                sort=number,
                status="demo",
                source=DEMO_SOURCE,
                license=DEMO_LICENSE,
                region=region,
            )
            artifact = _upsert(
                db,
                Artifact,
                f"00000000-0000-4002-8000-{number:012d}",
                name=f"演示文物{number}",
                era="待核验",
                category="待核验",
                description="仅用于开发演示，不代表正式资料。",
                unearthed_from="待核验",
                current_location="待核验",
                story="仅用于开发演示，不代表正式资料。",
                cover_image=None,
                status="demo",
                source=DEMO_SOURCE,
                license=DEMO_LICENSE,
            )
            inheritor = _upsert(
                db,
                Inheritor,
                f"00000000-0000-4003-8000-{number:012d}",
                name=f"演示传承人{number}",
                bio="待核验",
                avatar=None,
                status="demo",
                source=DEMO_SOURCE,
                license=DEMO_LICENSE,
                heritage=heritage,
            )
            if artifact not in heritage.artifacts:
                heritage.artifacts.append(artifact)
            if inheritor not in heritage.inheritors:
                heritage.inheritors.append(inheritor)
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed()
