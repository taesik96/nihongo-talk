# remote-keeper: 집 컴퓨터의 Claude Remote가 끊기지 않게 하기

nihongo-talk 앱과는 따로 쓰는 도구입니다. 앱 코드는 건드리지 않습니다.
Windows + Claude 데스크톱 앱 기준입니다.

## 하는 일
| 파일 | 하는 일 |
|---|---|
| `set-power.ps1` | 전원이 꽂혀 있으면 절전에 들어가지 않게 함 (화면은 10분 뒤 꺼짐) |
| `keep-remote.ps1` | Claude 데스크톱 앱이 꺼져 있으면 다시 켬 |
| `install-task.ps1` | 위 스크립트를 로그인할 때, 5분마다, 절전에서 깰 때 자동으로 돌리게 등록 |

## 한계 (먼저 읽어 주세요)
- 이 도구는 **앱이 닫혔을 때 다시 여는 것**까지만 합니다. 앱 안의 **Remote Control 스위치가 앱을 다시 열어도 저절로 켜져 있는지**는 직접 확인해야 합니다 (아래 4번). 안 켜져 있으면 알려 주세요. 다른 방법을 찾습니다.
- 앱은 켜져 있는데 연결만 끊긴 경우는 감지하지 못합니다. 그럴 때는 Chrome 원격 데스크톱으로 들어가서 Remote Control을 껐다 켭니다.
- 컴퓨터를 **재부팅**하면 로그인해야 앱이 켜집니다. 자동 로그인을 켜면 편하지만, 집에 다른 사람이 들어올 수 있으면 보안이 약해집니다.

## 설치 순서

**0. 이 폴더 받기** (집 컴퓨터, nihongo-talk 폴더의 터미널에서)
```
git fetch origin ccr-961f819e-v722tw
git checkout origin/ccr-961f819e-v722tw -- scripts/remote-keeper
cd scripts/remote-keeper
```

**1. 절전 끄기** (관리자 PowerShell: 시작 메뉴에서 PowerShell 우클릭 → 관리자 권한으로 실행)
```
powershell -ExecutionPolicy Bypass -File .\set-power.ps1
```

**2. 자동 실행 등록** (일반 PowerShell)
```
powershell -ExecutionPolicy Bypass -File .\install-task.ps1
```

**3. 시험**
```
powershell -ExecutionPolicy Bypass -File .\keep-remote.ps1 -Diagnose
```
앱이 켜져 있는데 `desktop app processes: 0`이 나오면 알려 주세요 (설치 위치에 맞게 고칩니다). 정상이면 이제 Claude 앱을 완전히 닫고 아래를 실행해 보세요. 앱이 다시 떠야 합니다.
```
Start-ScheduledTask -TaskName ClaudeRemoteKeeper
Get-Content "$env:LOCALAPPDATA\remote-keeper\keeper.log" -Tail 20
```

**4. Remote Control이 유지되는지 확인**
3번으로 앱이 다시 떴을 때, 설정 → Claude Code → Remote Control이 켜져 있고 폰에서 컴퓨터가 "온라인"으로 보이는지 봅니다.

## 응급 열쇠: Chrome 원격 데스크톱 (무료)
1. 집 컴퓨터 Chrome에서 https://remotedesktop.google.com/access 를 열고 "이 기기 설정"으로 설치, 이름과 PIN(6자리 이상)을 정합니다.
2. 폰에 "Chrome 원격 데스크톱" 앱을 설치하고 같은 구글 계정으로 로그인합니다.
3. 밖에서 Remote가 꺼졌을 때: 폰 앱에서 집 컴퓨터를 눌러 접속 → Claude 앱에서 Remote Control을 껐다 켭니다.
- 컴퓨터가 **완전히 잠든 상태**에서는 접속되지 않습니다. 절전을 껐으면 괜찮습니다.

## 되돌리기
```
powershell -ExecutionPolicy Bypass -File .\install-task.ps1 -Remove
powershell -ExecutionPolicy Bypass -File .\set-power.ps1 -Undo     (관리자)
```

## 전기세 (대략)
컴퓨터를 계속 켜 두면 가만히 있을 때 대략 30~80W, 화면이 꺼지면 조금 더 낮습니다. 한 달 계속 켜 두면 약 22~58kWh로, 주택용 누진 단계에 따라 **대략 수천 원에서 1만 원대 초반**이 더 나올 수 있습니다. 실제 값은 컴퓨터마다 달라서 전력 측정 플러그로 재 보면 정확합니다.
