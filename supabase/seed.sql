-- 36 ví dụ UI của ValoBook. Không ghi đè các thay đổi đang có.
insert into public.lineups(id,slug,goal,map,"mapSlug",agent,"agentSlug",skill,key,side,site,"fromPos","toPos",action,charge,bounces,steps,created_at)
select id,slug,goal,map,"mapSlug",agent,"agentSlug",skill,key,side,site,"fromPos","toPos",action,charge,bounces,
  coalesce(steps, '[{"text":""},{"text":""},{"text":""}]'::jsonb),now() - (id::int * interval '1 second')
from jsonb_to_recordset($seed$[
  {
    "id": "01",
    "map": "Ascent",
    "agent": "Sova",
    "site": "A",
    "key": "E",
    "skill": "Recon Bolt",
    "side": "atk",
    "goal": "Quét A Site trước khi vào",
    "fromPos": "A Lobby",
    "toPos": "A Site",
    "slug": "sova-ascent-a-site",
    "mapSlug": "ascent",
    "agentSlug": "sova",
    "action": "Đứng bắn",
    "charge": 2,
    "bounces": 0,
    "steps": [
      {
        "text": "Đứng sát thùng gỗ ở A Lobby.",
        "image": "/images/steps/01-1.png"
      },
      {
        "text": "Ngắm vào mép tòa nhà, ngay trên đầu cột cờ.",
        "image": "/images/steps/01-2.png"
      },
      {
        "text": "Thả tên trước lúc đồng đội ra khỏi A Main để quét A Site.",
        "image": "/images/steps/01-3.png"
      }
    ]
  },
  {
    "id": "02",
    "map": "Bind",
    "agent": "Viper",
    "site": "A",
    "key": "C",
    "skill": "Snake Bite",
    "side": "atk",
    "goal": "Chặn gỡ Spike cạnh xe tải",
    "fromPos": "A Short",
    "toPos": "A Truck",
    "slug": "viper-bind-02",
    "mapSlug": "bind",
    "agentSlug": "viper",
    "action": "Đứng bắn",
    "steps": [
      {
        "text": "",
        "image": "/images/steps/02-1.png"
      },
      {
        "text": "",
        "image": "/images/steps/02-2.png"
      },
      {
        "text": "",
        "image": "/images/steps/02-3.png"
      }
    ]
  },
  {
    "id": "03",
    "map": "Haven",
    "agent": "KAY/O",
    "site": "C",
    "key": "E",
    "skill": "ZERO/point",
    "side": "def",
    "goal": "Lấy thông tin C Long từ A",
    "fromPos": "A Site",
    "toPos": "C Long",
    "slug": "kayo-haven-03",
    "mapSlug": "haven",
    "agentSlug": "kayo",
    "action": "Đứng ném",
    "steps": [
      {
        "text": "",
        "image": "/images/steps/03-1.png"
      },
      {
        "text": "",
        "image": "/images/steps/03-2.png"
      },
      {
        "text": "",
        "image": "/images/steps/03-3.png"
      }
    ]
  },
  {
    "id": "04",
    "map": "Lotus",
    "agent": "Fade",
    "site": "B",
    "key": "E",
    "skill": "Haunt",
    "side": "def",
    "goal": "Quét B Site khi chiếm lại",
    "fromPos": "A Link",
    "toPos": "B Site",
    "slug": "fade-lotus-04",
    "mapSlug": "lotus",
    "agentSlug": "fade",
    "action": "Đứng ném",
    "steps": [
      {
        "text": "",
        "image": "/images/steps/04-1.png"
      },
      {
        "text": "",
        "image": "/images/steps/04-2.png"
      },
      {
        "text": "",
        "image": "/images/steps/04-3.png"
      }
    ]
  },
  {
    "id": "05",
    "map": "Icebox",
    "agent": "Killjoy",
    "site": "B",
    "key": "C",
    "skill": "Nanoswarm",
    "side": "atk",
    "goal": "Chặn gỡ Spike ở B Default",
    "fromPos": "B Green",
    "toPos": "B Default",
    "slug": "killjoy-icebox-05",
    "mapSlug": "icebox",
    "agentSlug": "killjoy",
    "action": "Đứng ném",
    "steps": [
      {
        "text": "",
        "image": "/images/steps/05-1.png"
      },
      {
        "text": "",
        "image": "/images/steps/05-2.png"
      },
      {
        "text": "",
        "image": "/images/steps/05-3.png"
      }
    ]
  },
  {
    "id": "06",
    "map": "Sunset",
    "agent": "Gekko",
    "site": "B",
    "key": "C",
    "skill": "Mosh Pit",
    "side": "atk",
    "goal": "Giữ Spike từ B Lobby",
    "fromPos": "B Lobby",
    "toPos": "B Default",
    "slug": "gekko-sunset-06",
    "mapSlug": "sunset",
    "agentSlug": "gekko",
    "action": "Đứng ném",
    "steps": [
      {
        "text": "",
        "image": "/images/steps/06-1.png"
      },
      {
        "text": "",
        "image": "/images/steps/06-2.png"
      },
      {
        "text": "",
        "image": "/images/steps/06-3.png"
      }
    ]
  },
  {
    "id": "07",
    "map": "Split",
    "agent": "Raze",
    "site": "A",
    "key": "E",
    "skill": "Paint Shells",
    "side": "atk",
    "goal": "Dọn góc gần A Main",
    "fromPos": "A Lobby",
    "toPos": "A Main",
    "slug": "raze-split-07",
    "mapSlug": "split",
    "agentSlug": "raze",
    "action": "Đứng ném",
    "steps": [
      {
        "text": "",
        "image": "/images/steps/07-1.png"
      },
      {
        "text": "",
        "image": "/images/steps/07-2.png"
      },
      {
        "text": "",
        "image": "/images/steps/07-3.png"
      }
    ]
  },
  {
    "id": "08",
    "map": "Fracture",
    "agent": "Brimstone",
    "site": "A",
    "key": "Q",
    "skill": "Incendiary",
    "side": "atk",
    "goal": "Giữ điểm đặt mặc định ở A",
    "fromPos": "Atk Spawn",
    "toPos": "A Default",
    "slug": "brimstone-fracture-08",
    "mapSlug": "fracture",
    "agentSlug": "brimstone",
    "action": "Đứng bắn"
  },
  {
    "id": "09",
    "map": "Pearl",
    "agent": "Fade",
    "site": "A",
    "key": "E",
    "skill": "Haunt",
    "side": "def",
    "goal": "Quét A Restaurant đầu round",
    "fromPos": "A Art",
    "toPos": "A Restaurant",
    "slug": "fade-pearl-09",
    "mapSlug": "pearl",
    "agentSlug": "fade",
    "action": "Đứng ném"
  },
  {
    "id": "10",
    "map": "Breeze",
    "agent": "KAY/O",
    "site": "B",
    "key": "E",
    "skill": "ZERO/point",
    "side": "def",
    "goal": "Kiểm tra hướng đẩy B Main",
    "fromPos": "B Site",
    "toPos": "B Elbow",
    "slug": "kayo-breeze-10",
    "mapSlug": "breeze",
    "agentSlug": "kayo",
    "action": "Đứng ném"
  },
  {
    "id": "11",
    "map": "Abyss",
    "agent": "Sova",
    "site": "A",
    "key": "E",
    "skill": "Recon Bolt",
    "side": "atk",
    "goal": "Quét A từ khu xuất phát",
    "fromPos": "Atk Spawn",
    "toPos": "A Site",
    "slug": "sova-abyss-11",
    "mapSlug": "abyss",
    "agentSlug": "sova",
    "action": "Đứng bắn",
    "charge": 2,
    "bounces": 0
  },
  {
    "id": "12",
    "map": "Corrode",
    "agent": "Viper",
    "site": "B",
    "key": "Q",
    "skill": "Poison Cloud",
    "side": "atk",
    "goal": "Che tầm nhìn B Tower",
    "fromPos": "B Lobby",
    "toPos": "B Tower",
    "slug": "viper-corrode-12",
    "mapSlug": "corrode",
    "agentSlug": "viper",
    "action": "Đứng bắn"
  },
  {
    "id": "13",
    "map": "Summit",
    "agent": "Sova",
    "site": "A",
    "key": "E",
    "skill": "Recon Bolt",
    "side": "def",
    "goal": "Quét A Lobby đầu round",
    "fromPos": "A Site",
    "toPos": "A Lobby",
    "slug": "sova-summit-13",
    "mapSlug": "summit",
    "agentSlug": "sova",
    "action": "Đứng bắn",
    "charge": 2,
    "bounces": 0
  },
  {
    "id": "14",
    "map": "Ascent",
    "agent": "Killjoy",
    "site": "B",
    "key": "C",
    "skill": "Nanoswarm",
    "side": "atk",
    "goal": "Giữ B Default từ ngoài Main",
    "fromPos": "B Lobby",
    "toPos": "B Default",
    "slug": "killjoy-ascent-14",
    "mapSlug": "ascent",
    "agentSlug": "killjoy",
    "action": "Đứng ném"
  },
  {
    "id": "15",
    "map": "Bind",
    "agent": "Brimstone",
    "site": "B",
    "key": "Q",
    "skill": "Incendiary",
    "side": "def",
    "goal": "Ngăn đối thủ đặt Spike ở B",
    "fromPos": "Def Spawn",
    "toPos": "B Default",
    "slug": "brimstone-bind-15",
    "mapSlug": "bind",
    "agentSlug": "brimstone",
    "action": "Đứng bắn"
  },
  {
    "id": "16",
    "map": "Haven",
    "agent": "Brimstone",
    "site": "C",
    "key": "Q",
    "skill": "Incendiary",
    "side": "atk",
    "goal": "Giữ C Default từ C Long",
    "fromPos": "C Long",
    "toPos": "C Default",
    "slug": "brimstone-haven-c-long",
    "mapSlug": "haven",
    "agentSlug": "brimstone",
    "action": "Đứng bắn",
    "steps": [
      {
        "text": "Vào góc sát tường tại C Long, ngay đoạn có bụi hoa tím.",
        "image": "/images/steps/16-1.png"
      },
      {
        "text": "",
        "image": "/images/steps/16-2.png"
      },
      {
        "text": "",
        "image": "/images/steps/16-3.png"
      }
    ]
  },
  {
    "id": "17",
    "map": "Lotus",
    "agent": "Gekko",
    "site": "A",
    "key": "C",
    "skill": "Mosh Pit",
    "side": "atk",
    "goal": "Chặn gỡ tại A Hut",
    "fromPos": "A Root",
    "toPos": "A Default",
    "slug": "gekko-lotus-17",
    "mapSlug": "lotus",
    "agentSlug": "gekko",
    "action": "Đứng ném"
  },
  {
    "id": "18",
    "map": "Icebox",
    "agent": "Viper",
    "site": "A",
    "key": "C",
    "skill": "Snake Bite",
    "side": "atk",
    "goal": "Chặn gỡ ở A Default",
    "fromPos": "A Belt",
    "toPos": "A Default",
    "slug": "viper-icebox-18",
    "mapSlug": "icebox",
    "agentSlug": "viper",
    "action": "Đứng bắn"
  },
  {
    "id": "19",
    "map": "Sunset",
    "agent": "Gekko",
    "site": "A",
    "key": "C",
    "skill": "Mosh Pit",
    "side": "def",
    "goal": "Dọn A Site khi chiếm lại",
    "fromPos": "A Link",
    "toPos": "A Site",
    "slug": "gekko-sunset-19",
    "mapSlug": "sunset",
    "agentSlug": "gekko",
    "action": "Đứng ném"
  },
  {
    "id": "20",
    "map": "Split",
    "agent": "Raze",
    "site": "B",
    "key": "E",
    "skill": "Paint Shells",
    "side": "atk",
    "goal": "Dọn góc sát B Main",
    "fromPos": "B Lobby",
    "toPos": "B Main",
    "slug": "raze-split-20",
    "mapSlug": "split",
    "agentSlug": "raze",
    "action": "Đứng ném"
  },
  {
    "id": "21",
    "map": "Fracture",
    "agent": "Brimstone",
    "site": "B",
    "key": "Q",
    "skill": "Incendiary",
    "side": "atk",
    "goal": "Giữ B Default từ B Main",
    "fromPos": "B Main",
    "toPos": "B Default",
    "slug": "brimstone-fracture-21",
    "mapSlug": "fracture",
    "agentSlug": "brimstone",
    "action": "Đứng bắn"
  },
  {
    "id": "22",
    "map": "Pearl",
    "agent": "Fade",
    "site": "B",
    "key": "E",
    "skill": "Haunt",
    "side": "def",
    "goal": "Quét B Site khi chiếm lại",
    "fromPos": "B Link",
    "toPos": "B Site",
    "slug": "fade-pearl-22",
    "mapSlug": "pearl",
    "agentSlug": "fade",
    "action": "Đứng ném"
  },
  {
    "id": "23",
    "map": "Breeze",
    "agent": "KAY/O",
    "site": "A",
    "key": "E",
    "skill": "ZERO/point",
    "side": "atk",
    "goal": "Vô hiệu hóa khu kim tự tháp A",
    "fromPos": "A Lobby",
    "toPos": "A Pyramids",
    "slug": "kayo-breeze-23",
    "mapSlug": "breeze",
    "agentSlug": "kayo",
    "action": "Đứng ném"
  },
  {
    "id": "24",
    "map": "Abyss",
    "agent": "Sova",
    "site": "B",
    "key": "E",
    "skill": "Recon Bolt",
    "side": "def",
    "goal": "Quét B Main từ trong site",
    "fromPos": "B Site",
    "toPos": "B Main",
    "slug": "sova-abyss-24",
    "mapSlug": "abyss",
    "agentSlug": "sova",
    "action": "Đứng bắn",
    "charge": 2,
    "bounces": 0
  },
  {
    "id": "25",
    "map": "Corrode",
    "agent": "Viper",
    "site": "A",
    "key": "C",
    "skill": "Snake Bite",
    "side": "atk",
    "goal": "Giữ Spike ở A từ Lobby",
    "fromPos": "A Lobby",
    "toPos": "A Site",
    "slug": "viper-corrode-25",
    "mapSlug": "corrode",
    "agentSlug": "viper",
    "action": "Đứng bắn"
  },
  {
    "id": "26",
    "map": "Summit",
    "agent": "Sova",
    "site": "B",
    "key": "E",
    "skill": "Recon Bolt",
    "side": "atk",
    "goal": "Quét nhanh B Site",
    "fromPos": "B Main",
    "toPos": "B Site",
    "slug": "sova-summit-26",
    "mapSlug": "summit",
    "agentSlug": "sova",
    "action": "Đứng bắn",
    "charge": 2,
    "bounces": 0
  },
  {
    "id": "27",
    "map": "Ascent",
    "agent": "Sova",
    "site": "B",
    "key": "E",
    "skill": "Recon Bolt",
    "side": "atk",
    "goal": "Quét B Site và cầu thang",
    "fromPos": "B Lobby",
    "toPos": "B Site",
    "slug": "sova-ascent-27",
    "mapSlug": "ascent",
    "agentSlug": "sova",
    "action": "Đứng bắn",
    "charge": 2,
    "bounces": 0
  },
  {
    "id": "28",
    "map": "Bind",
    "agent": "Viper",
    "site": "B",
    "key": "C",
    "skill": "Snake Bite",
    "side": "def",
    "goal": "Chặn đặt B khi xoay từ A",
    "fromPos": "Def Spawn",
    "toPos": "B Default",
    "slug": "viper-bind-28",
    "mapSlug": "bind",
    "agentSlug": "viper",
    "action": "Đứng bắn"
  },
  {
    "id": "29",
    "map": "Haven",
    "agent": "Brimstone",
    "site": "B",
    "key": "Q",
    "skill": "Incendiary",
    "side": "atk",
    "goal": "Giữ B Default từ Mid",
    "fromPos": "Mid Courtyard",
    "toPos": "B Default",
    "slug": "brimstone-haven-29",
    "mapSlug": "haven",
    "agentSlug": "brimstone",
    "action": "Đứng bắn"
  },
  {
    "id": "30",
    "map": "Lotus",
    "agent": "Fade",
    "site": "C",
    "key": "E",
    "skill": "Haunt",
    "side": "def",
    "goal": "Quét C Site khi chiếm lại",
    "fromPos": "C Hall",
    "toPos": "C Site",
    "slug": "fade-lotus-30",
    "mapSlug": "lotus",
    "agentSlug": "fade",
    "action": "Đứng ném"
  },
  {
    "id": "31",
    "map": "Ascent",
    "agent": "Sova",
    "site": "B",
    "key": "E",
    "skill": "Recon Bolt",
    "side": "def",
    "goal": "Kiểm tra B Lobby từ sâu trong site",
    "fromPos": "B Site",
    "toPos": "B Lobby",
    "slug": "sova-ascent-31",
    "mapSlug": "ascent",
    "agentSlug": "sova",
    "action": "Đứng bắn",
    "charge": 2,
    "bounces": 0
  },
  {
    "id": "32",
    "map": "Icebox",
    "agent": "KAY/O",
    "site": "A",
    "key": "C",
    "skill": "FRAG/ment",
    "side": "def",
    "goal": "Ngăn đặt Spike từ A Screens",
    "fromPos": "A Screens",
    "toPos": "A Default",
    "slug": "kayo-icebox-32",
    "mapSlug": "icebox",
    "agentSlug": "kayo",
    "action": "Đứng ném"
  },
  {
    "id": "33",
    "map": "Haven",
    "agent": "KAY/O",
    "site": "A",
    "key": "E",
    "skill": "ZERO/point",
    "side": "def",
    "goal": "Áp chế A Site khi chiếm lại",
    "fromPos": "A Link",
    "toPos": "A Site",
    "slug": "kayo-haven-33",
    "mapSlug": "haven",
    "agentSlug": "kayo",
    "action": "Đứng ném"
  },
  {
    "id": "34",
    "map": "Ascent",
    "agent": "Killjoy",
    "site": "A",
    "key": "C",
    "skill": "Nanoswarm",
    "side": "atk",
    "goal": "Giữ Spike bên máy phát điện",
    "fromPos": "A Lobby",
    "toPos": "A Generator",
    "slug": "killjoy-ascent-34",
    "mapSlug": "ascent",
    "agentSlug": "killjoy",
    "action": "Đứng ném"
  },
  {
    "id": "35",
    "map": "Bind",
    "agent": "Brimstone",
    "site": "A",
    "key": "Q",
    "skill": "Incendiary",
    "side": "atk",
    "goal": "Chặn gỡ trước xe tải",
    "fromPos": "A Short",
    "toPos": "A Truck",
    "slug": "brimstone-bind-35",
    "mapSlug": "bind",
    "agentSlug": "brimstone",
    "action": "Đứng bắn"
  },
  {
    "id": "36",
    "map": "Lotus",
    "agent": "Fade",
    "site": "A",
    "key": "E",
    "skill": "Haunt",
    "side": "def",
    "goal": "Quét A Main từ Tree",
    "fromPos": "A Tree",
    "toPos": "A Main",
    "slug": "fade-lotus-36",
    "mapSlug": "lotus",
    "agentSlug": "fade",
    "action": "Đứng ném"
  }
]$seed$::jsonb) as r(
  id text,slug text,goal text,map text,"mapSlug" text,agent text,"agentSlug" text,skill text,key text,side text,site text,
  "fromPos" text,"toPos" text,action text,charge smallint,bounces smallint,steps jsonb)
on conflict do nothing;
