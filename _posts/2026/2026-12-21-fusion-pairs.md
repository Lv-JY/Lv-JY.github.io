---
layout: post
project: fusion
featured: 1
cover: fusion
short_title: 复现 CDDFuse，先检查图像配对
title: 复现 CDDFuse，先看两张图能不能对上
subtitle: 数量相同、文件同名、空间对齐是三件事。用两组文件名检查融合前最容易忽略的一步。
tags: [多模态图像融合, 计算机视觉, Python]
---

复现 CDDFuse 时，我注意到推理脚本里读取红外图和可见光图的几行代码。脚本从一侧取出文件名，再去另一侧找同名文件。要是改用自己整理的数据，怎样才能确定这两张图确实应该放在一起？

我会把这个问题拆成两步。先查文件对应关系，再查画面里的同一个位置。

## 两边各有三张图，为什么只能配成两对

假设两个目录都放了三张图，按文件名排序后得到下面的结果。

| 序号 | 红外 | 可见光 |
| --- | --- | --- |
| 1 | 001.png | 001.png |
| 2 | 002.png | 003.png |
| 3 | 004.png | 004.png |

把两个列表直接交给 `zip`，第二对就错了。这里的文件名代表同一套采集编号，可以先比较集合，再生成配对清单。

```python
ir = {"001.png", "002.png", "004.png"}
vi = {"001.png", "003.png", "004.png"}

print("缺可见光", sorted(ir - vi))
print("缺红外", sorted(vi - ir))
print("可配对", sorted(ir & vi))
```

缺可见光的是 002，缺红外的是 003。剩下的 001 和 004 可以进入下一步。如果两个相机各自从 001 开始编号，这个前提就不成立了，需要先根据采集记录核对时间和场景，再建立明确的对应表。

## 留意文件名里的第二个点

我参考的 [CDDFuse 测试脚本](https://github.com/Zhaozixiang1228/MMIF-CDDFuse/blob/73681d28f6100461f1b214ecf77a93b495be227b/test_IVF.py) 在保存结果时，用第一个点之前的内容作为文件名。假设输入叫 `street.01.png` 和 `street.02.png`，两次生成的名字就都成了 `street.png`。推理能跑完，输出目录却可能少一张图。

如果统一输出 PNG，我会先列出所有目标文件名，发现重复就停下来。

```python
from collections import Counter
from pathlib import Path

names = ["street.01.png", "street.02.png"]
outputs = [Path(name).stem + ".png" for name in names]
duplicates = [n for n, count in Counter(outputs).items() if count > 1]
if duplicates:
    raise ValueError(duplicates)
print(outputs)
```

这里得到两个不同的名字。把输入换成 `street.jpg` 和 `street.png`，检查仍然会报错，因为统一扩展名后它们指向同一个文件。

## 同名之后，再看边缘

我会选几对样本，在两张图上找能同时辨认的固定结构，例如道路转角、屋顶轮廓或灯杆底座。分别看中心和四角，把对应点的坐标差记下来。行人和车辆可能在两次曝光之间移动，不适合当作唯一参照。

假设图像中心的路口相差 1 个像素，右上角的屋檐却差了 8 个像素。我会先核对原图是否经过不同的裁剪或缩放，再考虑配准方式。只把整幅图平移 1 个像素，很难同时对齐这两个位置。

下一次看到融合图里有双边缘，我会先把两张输入图和配对清单一起打开。确认输入对应之后，再去比较模型输出，排查范围会小很多。
