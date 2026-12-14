# Docker 요약 (한 장 버전)

> **Docker = 이동식 모듈 건물.** 앱을 어디에 세워도 똑같이 동작하는 상자에 담아 옮긴다.
> 해결하는 문제: **"내 PC에선 되는데요?"**

## 1. 설계도 → 틀 → 영업 중인 건물

```
Dockerfile ──build──► 이미지 ──run──► 컨테이너
 (레시피)             (건물 틀)        (영업 중인 지점)
                        │ push/pull
                        ▼
                     레지스트리 (이미지 창고: Docker Hub, ECR 등)
```

`이미지 : 컨테이너 = 붕어빵 틀 : 붕어빵`

## 2. 용어 대응표

| 용어 | 은행 비유 |
|---|---|
| Dockerfile | 건물 제작 설계서 |
| 이미지 | 완성된 건물 틀 (읽기 전용) |
| 컨테이너 | 실제 영업 중인 지점 |
| 볼륨 | 건물 밖 별도 금고실 (DB 데이터 보존) |
| 포트 매핑 | 외부 출입문 (`8000:8000` = 호스트:컨테이너) |
| docker compose | 건물 세트 설치서 (앱+DB 한 번에) |

## 3. Dockerfile 핵심

```dockerfile
FROM python:3.11-slim        # 기본 골조
WORKDIR /app                 # 작업 폴더
COPY requirements.txt .      # 설치 목록 먼저 (캐시 활용)
RUN pip install -r requirements.txt   # 빌드할 때 1번 실행
COPY . .                     # 코드 복사
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]  # 켤 때마다 실행
```

- `RUN` = 만들 때 한 번 / `CMD` = 켤 때마다
- `--host 0.0.0.0` 이 없으면 밖에서 접속 불가

## 4. compose 구조

```
docker-compose.yml
 ├─ app (FastAPI)  ──► "db" 라는 이름으로 접속
 ├─ db  (DB)
 └─ volumes: db_data  (데이터 보존)
```

> ⚠️ 컨테이너 안에서 `localhost`는 **자기 자신**. DB는 `localhost`가 아니라 **서비스 이름(db)**으로 접속.

## 5. 명령어 6개만

| 명령 | 의미 |
|---|---|
| `docker compose up -d` | 전체 시작 |
| `docker compose up --build` | 이미지 재빌드 후 시작 |
| `docker compose down` | 종료 (데이터 유지) |
| `docker compose down -v` | 종료 + **볼륨 삭제 (DB 데이터 사라짐!)** |
| `docker compose logs -f app` | 로그 보기 |
| `docker compose exec app bash` | 컨테이너 안으로 들어가기 |

## 6. 변경했을 때 할 일

| 변경 | 조치 |
|---|---|
| 파이썬 코드 | 자동 반영(reload) 또는 재시작 |
| 패키지 추가 / Dockerfile | `up --build` |
| 환경변수 | `up -d` (컨테이너 재생성) |
| DB 모델 | `docker compose exec app alembic upgrade head` |

## 7. 자주 막히는 곳

| 증상 | 원인 |
|---|---|
| DB 연결 실패 | 호스트를 `localhost`로 씀 → `db`로 |
| 시작 직후 DB 에러 | DB 준비 전 → `healthcheck` 설정 |
| 브라우저 접속 불가 | 포트 매핑 또는 `0.0.0.0` 누락 |
| 패키지 추가했는데 없다고 함 | 재빌드 안 함 |
| Docker daemon 연결 불가 | Docker Desktop 꺼져 있음 |

## 8. 배포와 연결

```
로컬: compose (앱+DB 컨테이너)
배포: 이미지 build → 레지스트리 push → 클라우드가 실행 + 관리형 DB(RDS/Cloud SQL)
```

배포 시 달라지는 것: `--reload` 제거, 비밀번호는 `.env`/시크릿 서비스로, DB는 관리형 사용.

## 9. 기획자 포인트

- 도커가 있으면 신규 팀원이 **`docker compose up` 한 줄**로 환경 완성
- 코드 배포와 데이터(DB)는 **별개**로 관리됨
- "이미지 새로 빌드" = 환경이 바뀌어 건물을 재조립한다는 뜻
