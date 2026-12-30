# 构建与测试

前端位于 app。桌面离线版无需打包工具，使用新版 Chromium 浏览器打开 app/index.html。无需在本地启动服务器。

## Android

本项目提供公开版的 Java、HTML、CSS、JavaScript、课程和已整理的词库。大型模型、转换后的词形索引、第三方库和签名私钥未提交到 Git。恢复运行资源需要同一版本的公开 APK，以下过程不包含重新训练或转换模型。

1. 准备 Python 3.11+、JDK 17、Android SDK 35、Gradle 8.11.1，并设置 ANDROID_HOME。
2. 下载 [Android 1.3.2](https://github.com/071hjm/VocaSail/releases/download/v1.3.2-offline/VocaSail-Android-Offline-1.3.2.apk) 到仓库根目录。
3. 在仓库根目录执行下面的命令。脚本验证固定的 SHA-256，只从 APK 提取运行资源，从 sherpa-onnx 官方发布页取经过校验的 AAR。首次 Gradle 构建需联网获取依赖。

```sh
python prepare.py VocaSail-Android-Offline-1.3.2.apk
gradle -p android assembleDebug
```

调试包使用独立的开发签名，不能覆盖官方发布包。请在测试设备上运行，卸载会清空本地数据。发布签名未随代码提供。

## 快速检查

- 打开内置课，确认时间轴跟随播放，点词打开详情。切换模块再返回，确认进度。
- 在 Android 设备断网导入英语短片，确认自动识别和中文翻译。导入自己的 SRT 后检查时间戳。
- 从其他应用选中英语，用分享菜单打开词卡。取消权限后验证普通课程仍可用。
- 电脑端打开单词书，悬停单词，用小卡收藏，再从收藏列表取消。
