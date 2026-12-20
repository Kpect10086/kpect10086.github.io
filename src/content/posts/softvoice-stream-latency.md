---
title: 从首包到起音：本地流式语音合成的延迟测量
description: 在 RTX 4060 上，用 36 句中、英、日语料做 144 次交叉配对实验，区分首包、起音、整句耗时与缓冲欠载。
date: 2026-12-21
category: AI
---

## 摘要

流式语音应用收到第一块音频时，距离第一声可辨识的发音还有多久？本文以 Qwen3-TTS 0.6B 的本地推理为例，分别测量数据到达和声学起音。在一张 RTX 4060 上，对 36 条中、英、日短句进行两轮配对实验。调整参考音频的编码尾部并启用 Flash Attention 后，预计起音时间的中位数从 209.8 ms 降至 84.2 ms。以文本为配对单位，36 句的平均起音时间均缩短。结果适用于本实验的软件栈与硬件环境，未测量扬声器实际出声的时刻。

## 一段日语样本

<audio controls preload="metadata" aria-label="日语合成语音示例，小猫跟着后退一步" style="display:block;width:100%;max-width:100%;margin:0.5rem 0 0.75rem" src="/media/softvoice-stream/kitten.ja.mp3"></audio>

[单独打开 MP3](/media/softvoice-stream/kitten.ja.mp3) · [日语台词与分句参数](https://github.com/Kpect10086/softvoice-stream/blob/v0.1.0-rc.1/examples/kitten.ja.json) · [轻语流扩展（npm）](https://www.npmjs.com/package/cortico-world-softvoice-stream)

> 那只小猫跟着我走。我停下，它也停下。我试着往后退了一步，结果它也往后退了一步。呵呵，很可爱吧？

这段样本长 17.87 秒。约第 16 秒出现的「ふふっ、かわいいでしょ」由最后一句连续生成，台词显式写入了「ふふっ」。四句话分别合成后，按预设的间隔拼接，句内没有剪接，也没有叠加笑声音效。同机重新加载模型后，导出的 428,855 个 PCM 采样点与原始母带逐点一致。播放器提供的是有损编码的 MP3。

这里有两种不同的可复现性。固定条件重建波形，可以用采样点验证。听者是否觉得笑声自然，需要另外设计盲听实验。这个例子经过人工筛选，不能代表随机生成的平均质量，也没有计入延迟测试。

## 1　测量起点和终点

[Hu 等人的 Qwen3-TTS 技术报告](https://arxiv.org/abs/2601.15621)描述了 12.5 Hz 音频编码、多码本和流式首包生成。另一方面，[VoXtream](https://arxiv.org/abs/2509.15969) 讨论了输入端只收到部分文本时如何提前开始合成。两类工作对输入可用时刻和输出事件的定义并不相同。本文从**完整文本已就绪**开始计时，研究本机 HTTP 请求之后的过程，不作跨论文速度排名。

设请求发出后，第 i 次读取完成的时间为 tᵢ，单位为毫秒。令 Nᵢ 为这次读取之前收到的完整采样点数。单声道音频采样率为 24 kHz，每毫秒消耗 24 个样本。

- **首包时间**取第一次收到有效 PCM 的时刻 t₁。响应头单独到达不计入。
- **起音偏移**取输出中第一个绝对幅度大于 327 的 16 位采样点下标，除以 24。这个阈值约等于满幅的 1%。
- **预计起音**等于首包时间加起音偏移。它假定首包一到就按标称采样率播放。
- **额外缓冲需求**取所有 tᵢ − Nᵢ / 24 的最大值，再减去 t₁。若结果为正，理想播放器需要至少多等这么久，才能在这条到达轨迹上避免断供。

以测试句 zh-02「请把书翻到第七页」第一轮为例，基线首包在 123.42 ms 到达，首个越阈样本位于包内约 17.79 ms 处，因此预计在 141.21 ms 起音。加速组的对应数值是 72.76、16.00 和 88.76 ms。对单条请求，这个加法关系严格成立。对一组请求，各分项的中位数通常不能直接相加。

## 2　控制条件与配对设计

实验运行于 Windows x64 和 NVIDIA GeForce RTX 4060 8 GB，使用 [Asryto 的轻核语音 0.5.8](https://github.com/scarlet20252025-cloud/coopanion-soft-voice/releases/tag/v0.5.8) 所带的 Q8 权重与 Vulkan 后端。模型是 [Qwen3-TTS-12Hz-0.6B-Base](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-Base)。参考音色固定，采样种子为 21，主模型与子模型温度分别为 0.81 和 0.68，二者的 top-k 均为 50。

| 控制项 | 基线 A | 加速组 B |
| --- | --- | --- |
| 参考音频编码 | 原始 55 帧 | 末帧重复 8 次，共 63 帧 |
| Flash Attention | 关闭 | 开启 |
| 整句缓存 | 关闭 | 关闭 |
| 起播策略 | 自适应 | 自适应 |

固定参考的末帧对应低能量区域。在参考端延长这一段，会改变模型生成开头的条件。它没有给输出额外插入 8 帧静音。两组同时改变了参考长度和注意力实现，因此只能估计组合效果。若要分离两者的贡献，需要补齐其余两种组合，做二因素实验。

两组均采用[相同的起播缓冲实现](https://github.com/Kpect10086/softvoice-stream/blob/v0.1.0-rc.1/softvoice_stream/buffer.py)。它根据已到达的音频块及近期补充速度，估计下一块到达前需要多少可播放样本。只在首次发声前移除接近静音的前缀，保留起音保护区。播放开始后连续传递样本。实验还逐句核对接收结果与源 PCM 的对应后缀，检查是否发生句中丢样。

[公开语料](https://github.com/Kpect10086/softvoice-stream/blob/v0.1.0-rc.1/examples/prompts.json)每种语言 12 句。两个模型上下文同时驻留，预热后串行合成。固定随机顺序，第一轮逐句交替采用 AB 和 BA，第二轮对每句交换先后，共 36 × 2 × 2 = 144 次正式请求。基线是同一适配器内的控制配置，未测上游桌面应用的完整延迟。

## 3　结果

| 指标 | 基线 A | 加速组 B |
| --- | ---: | ---: |
| 首包中位数 | 130.7 ms | 70.5 ms |
| 起音偏移中位数 | 65.5 ms | 15.4 ms |
| 预计起音中位数 | 209.8 ms | 84.2 ms |
| 预计起音第 95 百分位 | 289.1 ms | 103.1 ms |
| 预计起音低于 100 ms | 0 / 72 | 66 / 72 |
| 模拟缓冲欠载 | 0 / 72 | 0 / 72 |
| 实时因子 | 0.216 | 0.188 |

![36 条文本的两轮平均预计起音。每一行左端实心点表示加速组，右端空心点表示基线。](/media/softvoice-stream/paired.svg)

*图 1　每行对应一句话，各语种内按语料编号排序。点间距离是该句两轮平均起音时间之差。*

两组总体中位数的相对降幅为 59.9%。若把每句的两轮观测先取均值，再求基线减加速组的配对差，36 个差值的中位数为 **126.0 ms**。以句子为单位有放回重采样 10,000 次，取中位差的第 2.5 和第 97.5 百分位，得到 77.0 至 164.7 ms 的描述性区间。这里没有把同一句的两次执行当成两个独立文本。不同语言仍有语义相近的例句，区间不反映硬件和说话人之间的变异。

实时因子为全部请求耗时之和除以对应音频总时长。加速组约用 34.68 秒生成 184.69 秒音频。**更早起音与更快完成整句可以分离。** 例如 ja-06 第一轮的预计起音从 144.3 ms 降到 94.5 ms，但整句耗时从 735.5 ms 变为 736.4 ms，两个配置生成的语音长度也不同。

## 4　单实例复测与局限

仅加载加速组，用同一批 36 句逐句合成并立即重放，首次合成的预计起音中位数为 84.7 ms，重复命中为 20.5 ms。加载和预热另耗时约 1.20 和 0.28 秒。首次校验模型文件的另一轮加载用时约 4.19 秒。缓存命中的延迟不能代表新文本合成速度。

越过固定振幅阈值的声音可能是呼吸音，轻辅音也可能先于越阈时刻出现。本文没有通过声卡回录或人工听辨标定首个音素。缓冲估计没有涵盖音频设备调度、播放器二次缓冲、跨网传输和其他应用争用 GPU 的全部情况。零次模拟欠载也不能排除模型生成的异常停顿。进一步验证需要多机重复、音素起点标注、实际回放录音和随机化盲听。

## 数据与复现

**应用实现。** [轻语流 · SoftVoice Stream 0.1.0](https://www.npmjs.com/package/cortico-world-softvoice-stream/v/0.1.0) 将本文的加速配置封装为 Cortico World API 6 扩展，使用 Vulkan 推理。在 Windows x64 上，先解压[轻核语音 0.5.8 运行包](https://github.com/scarlet20252025-cloud/coopanion-soft-voice/releases/tag/v0.5.8)，再在扩展市场手动安装 `cortico-world-softvoice-stream`，设置包含 `portable-manifest.json` 的运行目录。启用后模型常驻，默认朗读桌宠成功发出的 `pet_say` 台词。本文的计时范围未包含桌宠读取台词与音频设备的延迟。详见[安装说明](https://github.com/Kpect10086/softvoice-stream#cortico)及[该版本的 npm 源码包](https://registry.npmjs.org/cortico-world-softvoice-stream/-/cortico-world-softvoice-stream-0.1.0.tgz)。

实验代码及数据归档于 [SoftVoice Stream v0.1.0-rc.1](https://github.com/Kpect10086/softvoice-stream/tree/v0.1.0-rc.1)，对应[提交 8f97665](https://github.com/Kpect10086/softvoice-stream/commit/8f97665ef8cf5443cff32e515ada16c290c6b03c)。[配对记录](https://github.com/Kpect10086/softvoice-stream/blob/v0.1.0-rc.1/results/rtx4060-paired.json)和[单实例记录](https://github.com/Kpect10086/softvoice-stream/blob/v0.1.0-rc.1/results/rtx4060-single.json)包含逐请求时序和各次读取的样本数。下载代码后，可用 Python 3.10 及以上版本运行 `python tools/report.py` 复算统计量，无须显卡或模型。重新执行推理实验的步骤见[方法说明](https://github.com/Kpect10086/softvoice-stream/blob/v0.1.0-rc.1/results/README.md)。
