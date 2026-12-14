# Docker 학습 노트 


## 0. Docker 한 장 지도

> **Docker = 이동식 모듈 건물 시스템.**
> 은행 지점(FastAPI 앱)을 **어디에 세워도 똑같이 동작하는 상자(컨테이너)**에 넣어서 옮긴다.

```
   설계도                     건물 모형(포장)                실제 영업 중인 건물
┌──────────┐   docker build  ┌──────────┐   docker run   ┌──────────────┐
│Dockerfile│ ──────────────► │  이미지    │ ─────────────► │   컨테이너     │
│  (레시피)  │                 │ (Image)  │                │ (Container)  │
└──────────┘                 └────┬─────┘                └──────────────┘
                                  │ push / pull
                                  ▼
                           ┌──────────────┐
                           │  레지스트리     │  (Docker Hub, ECR, Artifact Registry)
                           │ (이미지 보관소)  │
                           └──────────────┘
```

### 용어 대응표

| 도커 용어 | 은행 비유 | 한 줄 정의 |
|---|---|---|
| Dockerfile | 건물 제작 설계서 | 이미지를 만드는 순서(레시피) |
| 이미지 (Image) | 완성된 건물 모형/틀 | 실행에 필요한 모든 것이 담긴 읽기 전용 패키지 |
| 컨테이너 (Container) | 실제 영업 중인 지점 | 이미지를 실행한 것. 여러 개 동시에 가능 |
| 레지스트리 | 설계도 보관소 | 이미지를 저장/공유하는 곳 |
| 볼륨 (Volume) | 건물 밖 별도 금고실 | 컨테이너가 사라져도 데이터가 남는 저장소 |
| 네트워크 | 건물 간 연결 통로 | 컨테이너끼리 이름으로 통신 |
| docker compose | 건물 세트 설치서 | 여러 컨테이너(앱+DB)를 한 번에 정의/실행 |

### 클래스와 객체로 이해하기 (개발 개념과 연결)

```
이미지 : 컨테이너 = 클래스 : 인스턴스 = 붕어빵 틀 : 붕어빵
```

---

## 1. 왜 Docker를 쓰나

### 문제 상황: "내 PC에서는 되는데요?"

```
개발자 A PC     : Python 3.11, 라이브러리 v1.2, Windows   → 잘 돌아감
개발자 B PC     : Python 3.9,  라이브러리 v1.0, Mac       → 에러
운영 서버(Linux) : Python 3.8,  라이브러리 없음            → 에러
```

### Docker의 해결

```
앱 + Python + 라이브러리 + 설정을 한 상자에 담음
        │
        ▼
어디서 열어도(내 PC, 팀원 PC, AWS, GCP) 똑같이 동작
```

### 장점 정리

| 장점 | 설명 |
|---|---|
| 환경 통일 | 설치 순서/버전 차이로 인한 문제 제거 |
| 빠른 세팅 | 새 팀원이 `docker compose up` 한 줄로 개발환경 완성 |
| 격리 | 프로젝트마다 독립된 환경이라 서로 충돌 안 함 |
| 배포 용이 | 만든 이미지를 그대로 서버에 올리면 끝 |
| 재현성 | 같은 이미지는 항상 같은 결과 |

### 가상머신(VM)과의 차이

```
[가상머신]                         [Docker]
앱 | 앱                            앱 | 앱
OS | OS   (OS를 통째로 복제)         라이브러리 | 라이브러리
────────                           ───────────────
하이퍼바이저                         Docker 엔진
호스트 OS                           호스트 OS (커널 공유)
```

| | VM | Docker |
|---|---|---|
| 무게 | 무거움 (GB 단위) | 가벼움 (MB~수백MB) |
| 시작 속도 | 분 단위 | 초 단위 |
| 격리 수준 | 강함 (OS 분리) | 프로세스 수준 |

### 기획자 관점
- "환경 구축에 며칠 걸린다"가 **"몇 분"**으로 줄어드는 도구
- 신규 인원 온보딩, 데모 환경 구성, 배포 일정 산정에 영향

---

## 2. 핵심 개념 상세

### 2-1. 이미지 (Image)
- **읽기 전용**인 실행 패키지. 수정하려면 새로 빌드
- **레이어(층)** 구조: Dockerfile 한 줄이 한 층. 바뀐 층부터 다시 빌드하므로 캐시가 빠름

```
┌─────────────────────┐
│ 내 앱 코드 복사      │ ← 자주 바뀜 (맨 위)
├─────────────────────┤
│ 라이브러리 설치      │ ← 가끔 바뀜
├─────────────────────┤
│ Python 3.11 베이스   │ ← 거의 안 바뀜 (맨 아래)
└─────────────────────┘
```

### 2-2. 컨테이너 (Container)
- 이미지를 실행한 **살아있는 인스턴스**
- 삭제하면 안에 쓴 데이터도 사라짐 → 중요한 데이터는 **볼륨**에
- 한 이미지로 컨테이너를 여러 개 띄울 수 있음 (서버 증설 원리)

### 2-3. 레지스트리와 태그
```
이미지 이름 형식:   [저장소/]이름:태그
예)  python:3.11-slim      (공식 이미지, 태그=버전)
     myapp:1.0             (내 이미지)
     myapp:latest          (태그 생략 시 기본값)
```

### 2-4. 포트 매핑

```
내 PC(호스트)                 컨테이너 내부
  localhost:8000  ────────►   8000번 포트 (uvicorn)
        ▲
  -p 8000:8000  (호스트포트:컨테이너포트)
```

**컨테이너는 밖과 격리**되어 있어서, 포트를 열어주지 않으면 브라우저로 접속할 수 없습니다.

### 2-5. 볼륨과 바인드 마운트

| 종류 | 설명 | 용도 |
|---|---|---|
| 볼륨 (named volume) | 도커가 관리하는 저장공간 | **DB 데이터 보존** |
| 바인드 마운트 | 내 PC 폴더를 컨테이너에 연결 | **개발 중 코드 실시간 반영** |

```
바인드 마운트:  내 PC ./src  ◄──동기화──►  컨테이너 /app/src
                (코드 수정하면 컨테이너에 즉시 반영 → --reload 동작)
```

### 2-6. 네트워크와 서비스 이름

```
같은 compose 안의 컨테이너끼리는 "서비스 이름"으로 서로를 찾는다

   [app 컨테이너] ──"db:3306" 으로 접속──► [db 컨테이너]
   (localhost가 아님!)
```

> **가장 흔한 실수:** 컨테이너 안의 앱에서 DB 주소를 `localhost`로 쓰는 것. 컨테이너 입장에서 `localhost`는 **자기 자신**입니다. DB는 서비스 이름(`db`)으로 접속해야 합니다.

---

## 3. 설치 (Ch.3)

### 설치 대상

| 운영체제 | 설치물 |
|---|---|
| Windows / Mac | **Docker Desktop** (docker 엔진 + compose 포함) |
| Linux | Docker Engine + Compose 플러그인 |

### Windows 참고
- WSL2(Windows의 리눅스 환경) 기능을 사용하도록 설정됨
- 가상화(BIOS의 Virtualization) 기능이 켜져 있어야 함

### 설치 확인

```bash
docker --version           # 도커 버전
docker compose version     # compose 버전 (v2는 하이픈 없이 'docker compose')
docker run hello-world     # 테스트 컨테이너 실행. 환영 메시지가 나오면 성공
```

> 구버전은 `docker-compose`(하이픈) 명령을 썼고, 현재는 `docker compose`(공백)가 표준입니다. 자료에 따라 둘 다 보일 수 있습니다.

### docker compose를 쓰는 이유 (Ch.3-01)

```
[compose 없이]
docker network create ...
docker volume create ...
docker run -d --name db -e MYSQL_ROOT_PASSWORD=... -v ... -p ... mysql
docker run -d --name app -p 8000:8000 --network ... -e DB_URL=... myapp
→ 길고, 틀리기 쉽고, 팀원마다 다르게 침

[compose 사용]
docker compose up
→ docker-compose.yml 파일 한 장에 전부 적혀 있음 (설정을 코드로 공유)
```

---

## 4. Docker 이미지 만들기: Dockerfile (Ch.4)

### Dockerfile 명령어 사전

| 명령 | 의미 | 은행 비유 |
|---|---|---|
| `FROM` | 시작점이 될 베이스 이미지 | 기본 건물 골조 선택 |
| `WORKDIR` | 이후 명령이 실행될 작업 폴더 | 일할 사무실 지정 |
| `COPY` | 내 PC 파일을 이미지 안으로 복사 | 서류/장비 반입 |
| `RUN` | **빌드 중에** 명령 실행 (설치 등) | 건물 공사 |
| `ENV` | 환경변수 설정 | 건물 기본 설정값 |
| `EXPOSE` | 사용할 포트를 문서화 (실제 개방은 아님) | 출입문 위치 표시 |
| `CMD` | **컨테이너 시작 시** 기본 실행 명령 | 개점 시 첫 업무 |
| `ENTRYPOINT` | 고정 실행 명령 (CMD는 그 인자) | 반드시 하는 개점 절차 |

> `RUN`은 **만들 때 한 번**, `CMD`는 **켤 때마다**. 가장 헷갈리는 구분입니다.

### 기본 FastAPI Dockerfile (pip 방식)

```dockerfile
FROM python:3.11-slim                 # 1) 가벼운 파이썬 이미지에서 시작

WORKDIR /app                          # 2) 작업 폴더

COPY requirements.txt .               # 3) 의존성 목록만 먼저 복사 (캐시 활용)
RUN pip install --no-cache-dir -r requirements.txt   # 4) 라이브러리 설치

COPY . .                              # 5) 나머지 코드 복사

EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]   # 6) 실행
```

### 왜 requirements.txt를 먼저 복사하나? (레이어 캐시)

```
코드만 바뀐 경우:
  3,4단계(라이브러리 설치) → 캐시 재사용 ✅ (빠름)
  5단계부터 다시 빌드

COPY . . 를 먼저 하면:
  코드가 바뀔 때마다 라이브러리 설치부터 다시 → 느림 ❌
```

**자주 바뀌는 것은 아래(뒤)에, 안 바뀌는 것은 위(앞)에** 두는 것이 원칙입니다.

### `--host 0.0.0.0` 이 필요한 이유

| 설정 | 의미 |
|---|---|
| `127.0.0.1` (기본값) | 컨테이너 **내부에서만** 접속 가능 → 밖에서 접속 불가 |
| `0.0.0.0` | 모든 네트워크 인터페이스에서 접속 허용 → 포트 매핑이 동작 |

### uv를 쓰는 경우 (참고)

`uv`는 파이썬 패키지 관리 도구입니다. `pyproject.toml`, `uv.lock` 파일이 보이면 uv를 쓰는 프로젝트일 가능성이 높습니다. Dockerfile 형태는 프로젝트마다 다르므로 **실제 Dockerfile을 열어 확인**하는 것이 정확합니다. 일반적인 모양은 다음과 같습니다.

```dockerfile
FROM python:3.11-slim
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv   # uv 도구 복사

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen                                  # 잠금 파일 기준 정확히 설치

COPY . .
CMD ["uv", "run", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### .dockerignore

이미지에 **넣지 말 파일**을 적는 목록 (`.gitignore`와 비슷).

```
__pycache__/
.git/
.venv/
.env
*.pyc
```

- 이미지가 작아지고 빌드가 빨라짐
- **`.env`(비밀번호)가 이미지에 들어가는 사고를 방지**

### 빌드와 실행

```bash
docker build -t myapp:1.0 .
#             │  │         └ Dockerfile이 있는 폴더(현재)
#             │  └ 이미지 이름:태그
#             └ tag

docker run -d -p 8000:8000 --name myapp myapp:1.0
#          │  │            │             └ 실행할 이미지
#          │  │            └ 컨테이너 이름
#          │  └ 포트 매핑 (호스트:컨테이너)
#          └ 백그라운드 실행
```

---

## 5. docker compose 상세

### 한 장 구조도

```
docker-compose.yml
 ├─ services:
 │    ├─ app  (FastAPI)  ──┐ 같은 네트워크
 │    └─ db   (MySQL)    ◄─┘ "db" 라는 이름으로 접속
 ├─ volumes:
 │    └─ db_data  (DB 데이터 보존)
 └─ (networks: 생략하면 자동 생성)
```

### 예시: FastAPI + MySQL

```yaml
services:
  app:
    build: .                          # 현재 폴더의 Dockerfile로 이미지 빌드
    ports:
      - "8000:8000"                   # 호스트:컨테이너
    environment:
      DB_URL: mysql+aiomysql://user:password@db:3306/mydb   # 호스트가 'db'
    volumes:
      - .:/app                        # 개발용: 코드 실시간 반영
    depends_on:
      db:
        condition: service_healthy    # DB가 준비된 후에 앱 시작
    command: uvicorn main:app --host 0.0.0.0 --port 8000 --reload

  db:
    image: mysql:8.0                  # 공식 이미지 그대로 사용
    environment:
      MYSQL_ROOT_PASSWORD: rootpass
      MYSQL_DATABASE: mydb
      MYSQL_USER: user
      MYSQL_PASSWORD: password
    volumes:
      - db_data:/var/lib/mysql        # DB 데이터를 볼륨에 보관
    ports:
      - "3306:3306"                   # (선택) 내 PC에서 DB 도구로 접속할 때
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  db_data:
```

> 위는 학습용 예시입니다. 실제 프로젝트의 `docker-compose.yml`은 DB 종류/버전/설정이 다를 수 있으니 직접 열어 비교해 보세요.

### 항목별 해석

| 키 | 의미 |
|---|---|
| `services` | 띄울 컨테이너 목록 (각 항목이 하나의 "지점") |
| `build` | Dockerfile로 이미지를 **직접 만들어** 사용 |
| `image` | **이미 만들어진** 이미지를 가져다 사용 |
| `ports` | 호스트:컨테이너 포트 매핑 |
| `environment` | 환경변수 (DB 주소, 비밀번호 등) |
| `env_file` | `.env` 파일에서 환경변수 읽기 |
| `volumes` | 볼륨/바인드 마운트 |
| `depends_on` | 시작 순서 지정 |
| `healthcheck` | 컨테이너가 "정말 준비됐는지" 검사 |
| `command` | Dockerfile의 CMD를 덮어쓰는 실행 명령 |

### depends_on의 함정

```
depends_on: [db]                       → db "컨테이너 시작"만 기다림
                                         (DB가 실제로 접속 가능한 상태는 아닐 수 있음)

depends_on: db: condition: service_healthy
                                       → healthcheck 통과(= 실제로 준비됨)까지 기다림
```

앱이 시작하자마자 DB 연결에 실패하는 문제의 흔한 원인입니다.

### 환경변수와 .env

```
# .env  (Git에 올리지 않는다!)
DB_USER=user
DB_PASSWORD=password
```

```yaml
# docker-compose.yml
services:
  db:
    env_file: .env
```

| 원칙 | 이유 |
|---|---|
| 비밀번호를 코드/Dockerfile에 직접 쓰지 않는다 | Git/이미지에 노출 위험 |
| `.env`는 `.gitignore`, `.dockerignore`에 추가 | 유출 방지 |
| `.env.example`(값 비운 샘플)을 공유 | 팀원이 필요한 변수 목록을 알 수 있음 |

---

## 6. 자주 쓰는 명령어 사전

### 컨테이너 / 이미지 (docker)

| 명령 | 의미 |
|---|---|
| `docker ps` | **실행 중** 컨테이너 목록 |
| `docker ps -a` | 멈춘 것 포함 전체 |
| `docker images` | 이미지 목록 |
| `docker build -t 이름:태그 .` | 이미지 빌드 |
| `docker run -d -p 호스트:컨테이너 이미지` | 컨테이너 실행 |
| `docker stop 이름` / `docker start 이름` | 정지 / 시작 |
| `docker rm 이름` | 컨테이너 삭제 |
| `docker rmi 이미지` | 이미지 삭제 |
| `docker logs 이름` | 로그 보기 |
| `docker logs -f 이름` | 로그 실시간 따라가기 |
| `docker exec -it 이름 bash` | 실행 중인 컨테이너 **안으로 들어가기** |
| `docker system prune` | 안 쓰는 리소스 정리 (주의해서 사용) |

### compose

| 명령 | 의미 |
|---|---|
| `docker compose up` | 전체 서비스 시작 (로그가 터미널에 표시) |
| `docker compose up -d` | 백그라운드 시작 |
| `docker compose up --build` | **이미지 다시 빌드**하고 시작 |
| `docker compose down` | 컨테이너/네트워크 삭제 (볼륨은 유지) |
| `docker compose down -v` | **볼륨까지 삭제 (DB 데이터 삭제됨, 주의!)** |
| `docker compose ps` | compose 서비스 상태 |
| `docker compose logs -f app` | 특정 서비스 로그 |
| `docker compose exec app bash` | 서비스 컨테이너 안으로 들어가기 |
| `docker compose restart app` | 특정 서비스 재시작 |

### 컨테이너 안에서 작업하는 예 (FastAPI + alembic)

```bash
# DB 마이그레이션 적용
docker compose exec app alembic upgrade head

# 테스트 실행
docker compose exec app pytest -v

# DB 컨테이너에 접속해서 직접 확인 (MySQL 예)
docker compose exec db mysql -u user -p
```

> 마이그레이션이나 테스트는 **컨테이너 안에서** 실행해야 합니다. DB 호스트 이름(`db`)이 컨테이너 네트워크 안에서만 통하기 때문입니다.

---

## 7. 개발 워크플로우 한눈에

```
[하루 일과]
1) docker compose up -d          # 환경 켜기 (앱 + DB)
2) 코드 수정                      # 바인드 마운트 + --reload 로 자동 반영
3) http://localhost:8000/docs     # 브라우저로 확인
4) docker compose logs -f app     # 문제가 있으면 로그 확인
5) docker compose down            # 퇴근 (데이터는 볼륨에 보존)

[의존성/Dockerfile을 바꾼 경우]
   docker compose up --build

[모델(DB 구조)을 바꾼 경우]
   docker compose exec app alembic revision --autogenerate -m "메시지"
   docker compose exec app alembic upgrade head
```

### 어떤 변경이 어떤 조치를 요구하나

| 변경 내용 | 필요한 조치 |
|---|---|
| 파이썬 코드 수정 | 바인드 마운트 + reload면 자동, 아니면 재시작 |
| 패키지 추가 (requirements / pyproject) | **이미지 재빌드** (`up --build`) |
| Dockerfile 수정 | 이미지 재빌드 |
| 환경변수 수정 | 컨테이너 재생성 (`up -d`) |
| DB 모델 수정 | alembic 마이그레이션 |
| DB를 처음부터 다시 | `down -v` 후 `up` (데이터 삭제 주의) |

---

## 8. 배포와 Docker (Ch.15~17 연결)

```
[로컬]                    [클라우드]
Dockerfile
   │ build
   ▼
이미지 ── push ──► 레지스트리 (ECR / Artifact Registry / Docker Hub)
                        │ pull
                        ▼
                  클라우드가 컨테이너 실행 (ECS·Cloud Run 등)
                        │
                        ▼
                  관리형 DB (RDS / Cloud SQL) 연결
```

### 로컬 compose와 배포의 차이

| 항목 | 로컬 (compose) | 배포 |
|---|---|---|
| DB | compose 안의 db 컨테이너 | 클라우드 관리형 DB 권장 (백업/복구/가용성) |
| 데이터 보존 | 볼륨 | 관리형 DB가 담당 |
| 코드 반영 | 바인드 마운트 | **이미지를 새로 빌드해서 교체** |
| 실행 옵션 | `--reload` | `--reload` **제거** |
| 시크릿 | `.env` | 클라우드 시크릿 서비스 |
| 포트/접속 | localhost:8000 | 도메인 + HTTPS + 보안그룹 |

### 이미지 이름 규칙 (레지스트리에 올릴 때)

```
레지스트리주소/저장소명:태그
예)  123456789.dkr.ecr.ap-northeast-2.amazonaws.com/myapp:1.0   (AWS ECR 형태)
```

> 구체적인 배포 명령과 콘솔 화면은 AWS/GCP 업데이트에 따라 달라집니다. 실습 시에는 책의 절차와 **공식 문서의 최신 내용**을 함께 확인하세요.

### 개발용 vs 운영용 이미지 팁
- 운영 이미지는 가볍게: `slim` 베이스, `.dockerignore`, 불필요한 도구 제외
- 태그는 `latest`만 쓰지 말고 **버전/커밋 단위**로 붙여야 "어떤 버전이 떠 있는지" 추적 가능
- 컨테이너를 root가 아닌 일반 사용자로 실행하면 보안에 유리

---

## 9. 자주 만나는 문제와 해결

| 증상 | 원인 | 해결 |
|---|---|---|
| `Cannot connect to the Docker daemon` | Docker Desktop이 꺼져 있음 | Docker Desktop 실행 |
| `port is already allocated` | 해당 포트를 이미 다른 프로그램/컨테이너가 사용 중 | 포트 번호 변경 (`8001:8000`) 또는 사용 중인 것 종료 |
| 브라우저에서 접속 안 됨 | 포트 매핑 누락, 또는 `--host 0.0.0.0` 누락 | `ports`와 uvicorn 호스트 확인 |
| 앱이 DB에 연결 못 함 | DB 호스트를 `localhost`로 씀 | 서비스 이름(`db`)으로 변경 |
| 앱이 시작 직후 DB 에러로 종료 | DB가 아직 준비 안 됨 | `healthcheck` + `condition: service_healthy` |
| 패키지를 추가했는데 `ModuleNotFoundError` | 이미지가 옛날 것 | `docker compose up --build` |
| 코드를 고쳤는데 반영 안 됨 | 바인드 마운트 없음 / reload 없음 / 옛 이미지 | volumes, `--reload`, 재빌드 확인 |
| DB 데이터가 사라짐 | `down -v` 로 볼륨 삭제, 또는 볼륨 설정 없음 | 볼륨 설정 확인, `-v` 주의 |
| DB 초기 설정이 안 바뀜 | MySQL 초기화 환경변수는 **최초 생성 시에만** 적용됨 | 볼륨 삭제 후 재생성 (데이터 삭제 주의) |
| 이미지가 너무 큼 | `.dockerignore` 없음, 불필요 파일 포함 | `.dockerignore`, `slim` 베이스 |
| 디스크 용량 부족 | 안 쓰는 이미지/컨테이너 누적 | `docker system prune` (신중히) |
| Windows에서 느림 | 파일을 Windows 폴더에 두고 마운트 | WSL 리눅스 파일시스템 안에서 작업 |

### 디버깅 순서 (막혔을 때)

```
1) docker compose ps               → 컨테이너가 떠 있나? 재시작 반복 중인가?
2) docker compose logs app         → 앱 에러 메시지 확인
3) docker compose logs db          → DB 에러 확인
4) docker compose exec app bash    → 안으로 들어가 직접 확인 (환경변수, 파일 위치)
5) 그래도 이상하면 up --build      → 이미지 재빌드
```

---

## 10. 기획자 ↔ 개발자 소통 사전

### 개발자가 하는 말 번역

| 개발자 | 의미 |
|---|---|
| "도커로 띄우면 돼요" | 환경 설치 없이 한 줄로 실행 가능 |
| "이미지 새로 빌드해야 해요" | 패키지/환경이 바뀌어서 건물 재조립 필요 |
| "컨테이너 재시작할게요" | 해당 서비스만 껐다 켬 |
| "볼륨 날아갔어요" | DB 데이터가 삭제됨 (심각한 상황일 수 있음) |
| "스테이징에 배포했어요" | 운영 전 테스트용 환경에 올림 |
| "로컬은 되는데 서버는 안 돼요" | 환경변수/DB 주소/버전 차이를 의심 |

### 기획 일정과 연결되는 포인트

| 상황 | 기획자가 알아둘 점 |
|---|---|
| 새 팀원 합류 | 도커 환경이 있으면 **첫날부터 실행 가능** |
| 데모/시연 준비 | 이미지로 만들어 두면 **어디서든 동일 시연** 가능 |
| 배포 일정 | 이미지 빌드 → 푸시 → 실행까지 절차가 있어 **배포 시간 확보** 필요 |
| 환경 분리 | 개발 / 스테이징 / 운영 환경을 따로 두는 것이 안전 |
| 데이터 이슈 | DB는 볼륨/관리형 DB로 별도 관리됨. **코드 배포와 데이터는 별개** |

---

## 11. 학습 중인 웹개발 프로젝트에 적용하기

폴더에서 아래 파일을 찾아 위 개념과 연결해 보세요.

| 찾을 파일 | 확인할 것 |
|---|---|
| `Dockerfile` | `FROM`(베이스), `COPY`/`RUN`(설치), `CMD`(실행 명령) |
| `docker-compose.yml` | `services`(앱, DB), `ports`, `environment`, `volumes`, `depends_on` |
| `.env` / `.env.example` | 어떤 환경변수가 필요한지 |
| `.dockerignore` | 이미지에 넣지 않는 파일 |
| `pyproject.toml`, `uv.lock` | 파이썬 의존성 관리 방식(uv) |
| `alembic.ini`, `migrations/` | DB 구조 변경 이력 |

### 읽기 연습 순서
1. `docker-compose.yml`을 열어 **서비스가 몇 개인지**부터 센다 (앱, DB 등)
2. 각 서비스가 **build인지 image인지** 구분
3. 앱의 `ports` → 브라우저로 접속할 주소 확인
4. 앱의 DB 호스트가 **서비스 이름**으로 되어 있는지 확인
5. `volumes`로 **어떤 데이터가 보존되는지** 확인
6. Dockerfile을 열어 **레이어 순서**를 읽어 본다

---

## 12. 복습 체크리스트

- [ ] Dockerfile → 이미지 → 컨테이너의 관계를 그릴 수 있다
- [ ] 이미지와 컨테이너의 차이를 설명할 수 있다 (틀 vs 붕어빵)
- [ ] "내 PC에선 되는데" 문제를 Docker가 어떻게 해결하는지 설명할 수 있다
- [ ] `RUN`과 `CMD`의 차이를 설명할 수 있다
- [ ] 포트 매핑 `8000:8000`을 해석할 수 있다
- [ ] 컨테이너 안에서 `localhost`가 자기 자신임을 이해한다
- [ ] 볼륨이 왜 필요한지 설명할 수 있다 (DB 데이터 보존)
- [ ] `up`, `up --build`, `down`, `down -v`의 차이를 안다
- [ ] 패키지를 추가했을 때 왜 재빌드가 필요한지 안다
- [ ] 로컬 compose와 클라우드 배포의 차이를 표로 설명할 수 있다

---

## 부록: 한 줄 요약 카드

```
Dockerfile  = 레시피          이미지    = 완성된 틀
컨테이너    = 실행 중 인스턴스  볼륨      = 영구 보관함
compose     = 여러 개 한 번에   레지스트리 = 이미지 창고
포트 매핑   = 외부 출입문       서비스 이름 = 컨테이너 간 주소
```
