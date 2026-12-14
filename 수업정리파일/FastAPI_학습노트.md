# FastAPI 학습 노트 (기획자 관점 + 은행 비유)


## 0. 숲: FastAPI 한 장 지도

> **FastAPI = 은행 창구 직원.**
> 고객(클라이언트)의 요청을 받아, 서류를 검사하고(스키마), 금고(DB)에서 꺼내거나 넣고(CRUD), 영수증(응답)을 돌려준다.

```
[클라이언트: 웹/앱]
      │ HTTP 요청 (JSON)
      ▼
┌──────────────────────── FastAPI 앱 ────────────────────────┐
│                                                             │
│  ① 라우터      URL + 메서드로 담당 함수 찾기                  │
│     ▼                                                       │
│  ② 요청 스키마  입력값 검증 (틀리면 422 반려)                  │
│     ▼                                                       │
│  ③ CRUD        생성/조회/수정/삭제 로직                       │
│     ▼                                                       │
│  ④ DB 모델     테이블 구조 (SQLAlchemy)  ◄──►  🗄️ DB         │
│     ▼                                                       │
│  ⑤ 응답 스키마  내보낼 항목만 골라 JSON으로 변환                │
│                                                             │
└─────────────────────────────────────────────────────────────┘
      │ HTTP 응답 (JSON + 상태코드)
      ▼
[클라이언트]
```

### 구성 요소 대응표

| 기술 요소 | 은행 비유 | 기획 문서와의 연결 |
|---|---|---|
| 클라이언트 | 고객 | 화면/앱 |
| 엔드포인트(API) | 창구 | API 명세서 한 줄 |
| 라우터 | 안내 데스크 | 화면별 API 목록 |
| 요청 스키마 | 신청서 양식 | 입력 필드 정의 |
| 응답 스키마 | 영수증 양식 | 출력(표시) 필드 정의 |
| DB 모델 | 금고 칸 설계도 | 변수정의서, ERD |
| CRUD | 출납 업무 | 등록/조회/수정/삭제 기능 |
| 의존성 주입(Depends) | 열쇠 대여 | 개발자 영역 (몰라도 됨) |
| 비동기(async) | 번호표 시스템 | 동시 접속 성능 |
| 유닛 테스트 | 개점 전 모의 업무 | 인수 조건 |
| Docker | 이동식 건물 | 환경 통일 (→ Docker_학습노트.md) |

### 책 목차와 이 노트의 대응

| 책 | 이 노트 |
|---|---|
| Ch1 개요 | 2장 |
| Ch2 파이썬 문법 | 3장 |
| Ch3~4 Docker | Docker_학습노트.md |
| Ch5~6 설치, Hello World | 4장 |
| Ch7 구조/디렉터리 | 5장 |
| Ch8 라우터 | 6장 |
| Ch9~10 스키마 | 7장 |
| Ch11 DB 연결/모델 | 8장 |
| Ch12 CRUD | 9장 |
| 의존성 주입 | 10장 |
| Ch13 비동기 | 11장 |
| Ch14 테스트 | 12장 |
| Ch15~17 배포 | 13장 |

---

## 1. 요청 하나의 일생 (전체 흐름 시나리오)

**시나리오: 회원이 "계좌 개설" 버튼을 누른다**

```
POST /accounts   body: {"name":"예림","email":"a@b.com"}
   │
   ▼ 1) 서버(uvicorn)가 요청 수신 → FastAPI 앱으로 전달
   ▼ 2) main.py에 등록된 라우터 중 "POST /accounts" 함수 탐색
   ▼ 3) 요청 스키마(AccountCreate)로 body 검증
   │        └ 실패 → 422 Unprocessable Entity (자동 응답)
   ▼ 4) Depends(get_db)로 DB 세션 확보
   ▼ 5) CRUD 함수 호출: Account 객체 생성 → add → commit
   ▼ 6) DB가 id 부여 → refresh로 읽어옴
   ▼ 7) 응답 스키마(AccountResponse)로 변환 (민감정보 제외)
   ▼ 8) JSON + 상태코드 200/201 반환
   ▼
{"id":1,"name":"예림","email":"a@b.com"}
```

**디버깅할 때의 지도로도 쓰입니다.**

| 증상 | 의심 부서 |
|---|---|
| 404 Not Found | 라우터 (URL/메서드 틀림, 라우터 등록 누락) |
| 422 | 요청 스키마 (보낸 데이터가 양식과 다름) |
| 500 | CRUD/DB (코드 오류, DB 연결, 제약조건 위반) |
| 응답에 필드가 없거나 넘침 | 응답 스키마 |

---

## 2. FastAPI 개요 (Ch.1)

### 한 줄 정의
파이썬으로 **웹 API 서버**를 빠르게 만드는 프레임워크.

### 핵심 특징

| 특징 | 설명 |
|---|---|
| 빠르다 | 비동기(ASGI) 기반이라 동시 요청 처리에 강함 |
| 자동 문서화 | 코드를 짜면 `/docs`(Swagger UI)가 자동 생성됨 |
| 타입 힌트 기반 | `name: str` 처럼 적으면 검증 + 문서가 자동으로 따라옴 |
| 검증 내장 | Pydantic이 입력 검증을 담당 |

### 내부 구성품 (모두 "부품")

```
FastAPI = Starlette(웹 처리) + Pydantic(데이터 검증) + 타입 힌트
실행은 uvicorn(ASGI 서버)이 담당
```

| 부품 | 은행 비유 |
|---|---|
| FastAPI | 창구 업무 규칙집 |
| Starlette | 건물 기본 골조 |
| Pydantic | 서류 검사기 |
| uvicorn | 창구를 실제로 열어두는 영업 시스템 |

### 기획자에게 좋은 점
**`/docs` 화면이 곧 살아있는 API 명세서**입니다. 개발자가 만든 API를 기획자가 직접 눌러보며 확인할 수 있습니다.

### 비교: Flask / Django와 어디쯤?

| | FastAPI | Flask | Django |
|---|---|---|---|
| 성격 | API 특화, 현대적 | 가볍고 자유로움 | 올인원(관리자 화면, ORM 포함) |
| 자동 문서 | O | X (별도 설치) | X (별도 설치) |
| 비동기 | 기본 지원 | 제한적 | 부분 지원 |

---

## 3. 파이썬 문법 복습 (Ch.2)

FastAPI 코드를 읽으려면 **4가지**만 알면 됩니다.

### 3-1. 클래스 상속

> 비유: 공통 양식을 한 번 만들고, 각 서류가 물려받는다.

```python
class AccountBase(BaseModel):      # 부모: 공통 항목
    name: str
    email: str

class AccountCreate(AccountBase):  # 자식: 부모 항목 그대로 + 추가 가능
    password: str

class AccountResponse(AccountBase):
    id: int                        # 부모 항목(name, email) + id
```

- `class 자식(부모):` 형태가 상속
- 자식은 부모의 항목을 **모두 가지고** 시작
- 스키마와 DB 모델 양쪽에서 계속 등장

### 3-2. 데코레이터

> 비유: 함수에 "이 URL 담당"이라는 **명찰**을 붙인다.

```python
@router.get("/accounts/{id}")      # ← 데코레이터 (명찰)
def read_account(id: int):         # ← 일반 함수
    ...
```

- `@`로 시작하는 줄이 데코레이터
- 함수를 **감싸서** 기능을 덧붙임. FastAPI에서는 "URL과 함수를 연결"하는 역할
- 직접 만들 일은 적고, **읽을 줄만 알면 충분**

### 3-3. 타입 힌트

```python
def add(a: int, b: int) -> int:    # a,b는 정수, 반환도 정수
    return a + b
```

- 파이썬은 원래 강제하지 않지만, **FastAPI는 이걸 읽어서 검증**에 사용
- `str`, `int`, `float`, `bool`, `list[str]`, `str | None`(없어도 됨) 등

### 3-4. async / await

```python
async def get_data():              # 비동기 함수 선언
    result = await db_call()       # 기다리는 동안 다른 일 처리 가능
    return result
```

- 자세한 내용은 11장
- 규칙: **`await`는 `async def` 안에서만 쓸 수 있다**

---

## 4. 설치와 Hello World (Ch.5~6)

### 최소 코드

```python
# main.py
from fastapi import FastAPI

app = FastAPI()                    # 은행 지점 하나 개설

@app.get("/hello")                 # GET /hello 로 오면
async def hello():
    return {"message": "hello world"}   # 이 JSON을 돌려줌
```

### 실행

```bash
uvicorn main:app --reload
#        │    │     └ 코드 수정 시 자동 재시작 (개발용)
#        │    └ 파일 안의 app 변수
#        └ main.py 파일
```

| 확인할 주소 | 용도 |
|---|---|
| `http://localhost:8000/hello` | 실제 응답 확인 |
| `http://localhost:8000/docs` | Swagger 자동 문서 (직접 요청 테스트 가능) |
| `http://localhost:8000/redoc` | 읽기용 문서 |

### 코드 의미 해부

| 코드 | 의미 |
|---|---|
| `app = FastAPI()` | 앱 인스턴스 생성. 모든 것의 출발점 |
| `@app.get("/hello")` | GET 방식 + 경로 연결 |
| `return {...}` | 딕셔너리를 반환하면 자동으로 JSON 변환 |
| `main:app` | `main.py` 안의 `app`을 실행 |

---

## 5. 애플리케이션 구조 (Ch.7)

```
📁 프로젝트
 ├─ 📄 main.py         정문: 앱 생성, 라우터 등록
 ├─ 📄 db.py           금고 열쇠 관리: DB 연결, 세션
 ├─ 📁 routers/        안내 데스크: URL → 함수
 ├─ 📁 schemas/        서류 양식: 요청/응답 모양
 ├─ 📁 models/         금고 설계도: 테이블 구조
 ├─ 📁 cruds/          출납 매뉴얼: DB 조작 함수
 ├─ 📁 migrations/     설계도 변경 이력 (alembic)
 └─ 📁 tests/          점검 체크리스트
```

### main.py가 하는 일: 라우터 등록

```python
from fastapi import FastAPI
from routers import account

app = FastAPI()
app.include_router(account.router)   # 안내 데스크를 지점에 배치
```

### 왜 폴더를 나누나?
- 기능이 늘어도 **어디를 고쳐야 하는지 명확**
- "입력 항목 변경 → schemas", "컬럼 추가 → models + migrations", "URL 변경 → routers"

> 폴더 이름은 프로젝트마다 다를 수 있습니다 (예: `api/`, `crud/`, `core/`). **역할 분리 원칙**만 기억하면 됩니다.

---

## 6. 라우터 (Ch.8)

### 한 줄 정의
**URL + HTTP 메서드**를 **함수**에 연결한다.

### HTTP 메서드와 CRUD 대응

| 메서드 | CRUD | 은행 업무 | 예시 |
|---|---|---|---|
| POST | Create | 계좌 개설 | `POST /accounts` |
| GET | Read | 잔액 조회 | `GET /accounts/1` |
| PUT / PATCH | Update | 정보 변경 | `PUT /accounts/1` |
| DELETE | Delete | 계좌 해지 | `DELETE /accounts/1` |

> PUT은 전체 교체, PATCH는 일부만 수정하는 관례입니다.

### 기본 형태

```python
from fastapi import APIRouter
router = APIRouter()

@router.get("/accounts")
async def list_accounts():
    ...
```

### 데이터를 받는 3가지 방법

```python
# 1) 경로 매개변수 (Path): URL 안의 값
@router.get("/accounts/{account_id}")
async def get_one(account_id: int): ...
# 호출: GET /accounts/3

# 2) 쿼리 매개변수 (Query): ? 뒤의 값
@router.get("/accounts")
async def list_all(skip: int = 0, limit: int = 10): ...
# 호출: GET /accounts?skip=0&limit=10

# 3) 요청 본문 (Body): JSON으로 보냄 (스키마로 받음)
@router.post("/accounts")
async def create(body: AccountCreate): ...
```

| 방식 | 언제 | 기획 문서 표현 |
|---|---|---|
| Path | 특정 대상 지정 (id) | "상세 조회 API: /대상/{id}" |
| Query | 필터, 정렬, 페이징 | "목록 API: 검색어, 페이지, 개수" |
| Body | 생성/수정할 데이터 | "요청 필드 목록" |

### 상태코드 지정과 에러 반환

```python
from fastapi import HTTPException, status

@router.post("/accounts", status_code=status.HTTP_201_CREATED)
async def create(...): ...

@router.get("/accounts/{id}")
async def get_one(id: int, db=Depends(get_db)):
    account = await crud.get_account(db, id)
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")
    return account
```

### 자주 쓰는 상태코드

| 코드 | 의미 | 은행 비유 |
|---|---|---|
| 200 OK | 성공 | 처리 완료 |
| 201 Created | 생성 성공 | 계좌 개설 완료 |
| 204 No Content | 성공, 돌려줄 내용 없음 | 해지 완료 |
| 400 Bad Request | 요청 자체가 잘못됨 | 접수 불가 |
| 401 Unauthorized | 로그인 필요 | 신분증 제시 요청 |
| 403 Forbidden | 권한 없음 | 직원 전용 구역 |
| 404 Not Found | 대상 없음 | 없는 계좌 |
| 422 | 양식 검증 실패 | 신청서 반려 |
| 500 | 서버 내부 오류 | 은행 시스템 장애 |

### 기획자 체크
- 화면 하나에 필요한 API 목록 = 라우터 함수 목록
- **실패 케이스(404, 400 등)의 메시지/동작**을 기획서에 미리 정의해 두면 좋음

---

## 7. 스키마 (Ch.9, Ch.10)

### 한 줄 정의
데이터의 **모양(항목, 타입, 규칙)**을 정의한 **서류 양식**. Pydantic `BaseModel`로 만든다.

### 요청 스키마 vs 응답 스키마

```
클라이언트 ──(JSON)──► [요청 스키마 검증] ──► 처리 ──► [응답 스키마 변환] ──(JSON)──► 클라이언트
```

| | 요청 스키마 (Ch.10) | 응답 스키마 (Ch.9) |
|---|---|---|
| 방향 | 손님 → 은행 | 은행 → 손님 |
| 역할 | 들어오는 값 검증 | 나가는 값 선별/변환 |
| 은행 비유 | 신청서 | 영수증 |
| 예시 차이 | `password` 있음 | `password` 없음, `id` 있음 |
| 실패 시 | 422 자동 반환 | 개발 오류 (서버 500) |

### 코드

```python
from pydantic import BaseModel, Field, EmailStr

class AccountBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="이름")
    email: EmailStr

class AccountCreate(AccountBase):
    password: str = Field(..., min_length=8)

class AccountUpdate(BaseModel):                 # 수정은 보통 전부 선택값
    name: str | None = None
    email: EmailStr | None = None

class AccountResponse(AccountBase):
    id: int

    model_config = {"from_attributes": True}    # DB 객체 → 응답 변환 허용
```

> `EmailStr`을 쓰려면 `email-validator` 패키지가 필요합니다 (`pip install pydantic[email]`).
> 구버전 Pydantic(v1)에서는 `class Config: orm_mode = True` 형태로 쓰였습니다. 책/자료의 버전에 맞춰 읽으세요.

### 필드 규칙 표

| 표기 | 의미 |
|---|---|
| `name: str` | 필수, 문자열 |
| `name: str \| None = None` | 선택, 없으면 None |
| `age: int = 0` | 선택, 기본값 0 |
| `Field(..., min_length=1)` | 필수 + 최소 길이 |
| `Field(ge=0, le=150)` | 0 이상 150 이하 |
| `list[str]` | 문자열 목록 |

### 라우터와 연결

```python
@router.post("/accounts", response_model=AccountResponse, status_code=201)
async def create(body: AccountCreate, db=Depends(get_db)):
    return await crud.create_account(db, body)
```

- `body: AccountCreate` → **들어올 때** 검증
- `response_model=AccountResponse` → **나갈 때** 항목 필터링 (비밀번호 자동 제외)

### 검증 실패 시 응답 예시 (422)

```json
{
  "detail": [
    {"loc": ["body", "email"], "msg": "value is not a valid email address", "type": "value_error"}
  ]
}
```

`loc`이 **어느 필드가 틀렸는지** 알려줍니다. 개발자와 소통할 때 이 필드를 보여달라고 하면 빠릅니다.

### 기획 문서 ↔ 스키마 변환 연습

| 기획서 입력 정의 | 스키마 코드 |
|---|---|
| 이름 / 필수 / 최대 100자 | `name: str = Field(..., max_length=100)` |
| 이메일 / 필수 / 이메일 형식 | `email: EmailStr` |
| 메모 / 선택 | `memo: str \| None = None` |
| 나이 / 필수 / 0~150 | `age: int = Field(..., ge=0, le=150)` |

---

## 8. 데이터베이스 연결과 DB 모델 (Ch.11)

### 전체 그림

```
  FastAPI 앱 ──(db.py의 engine/session)──► 🗄️ DB
       │
  models/ 의 클래스 = 테이블 한 개
  Column 한 줄     = 컬럼 한 개
```

### 8-1. DB 연결: db.py

```python
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base

DB_URL = "mysql+aiomysql://user:password@db:3306/mydb"
#         │      │          │     │        │   │   └ DB 이름
#         │      │          │     │        │   └ 포트
#         │      │          │     │        └ 호스트(도커에서는 서비스 이름)
#         │      │          │     └ 비밀번호
#         │      │          └ 사용자
#         │      └ 비동기 드라이버
#         └ DB 종류

engine = create_async_engine(DB_URL, echo=True)   # echo: 실행 SQL을 로그로 출력
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()

async def get_db():
    async with async_session() as session:
        yield session            # 요청마다 세션 대여, 끝나면 자동 반납
```

| 용어 | 은행 비유 |
|---|---|
| engine | 금고로 가는 통로 |
| session | 한 번의 업무 동안 빌리는 열쇠 |
| Base | 금고 설계도의 공통 부모 |
| DB_URL | 금고 주소와 출입 정보 (**비밀: 코드에 직접 쓰지 말고 환경변수로**) |

> DB 종류별 드라이버 예: MySQL `mysql+aiomysql`, PostgreSQL `postgresql+asyncpg`, SQLite `sqlite+aiosqlite`.

### 8-2. DB 모델

```python
from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship

class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)

    transactions = relationship("Transaction", back_populates="account")

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)
    amount = Column(Integer, nullable=False)

    account = relationship("Account", back_populates="transactions")
```

### 변수정의서 ↔ Column 대응표

| 변수정의서 칸 | 코드 |
|---|---|
| 테이블명 | `__tablename__` |
| 컬럼명 | 변수 이름 (`name =`) |
| 데이터 타입 | `Integer`, `String(길이)`, `Boolean`, `DateTime`, `Float`, `Text` |
| PK | `primary_key=True` |
| FK | `ForeignKey("테이블.컬럼")` |
| 필수 여부 | `nullable=False` |
| 중복 불가 | `unique=True` |
| 기본값 | `default=...` |
| 테이블 간 관계(1:N) | `relationship(...)` |

### 8-3. 스키마와 모델은 다르다

| | 스키마 (Pydantic) | 모델 (SQLAlchemy) |
|---|---|---|
| 역할 | API 입출력 서류 | DB 테이블 구조 |
| 위치 | schemas/ | models/ |
| 비밀번호 | 요청엔 `password`, 응답엔 없음 | `hashed_password` 로 저장 |
| id | 요청엔 없음, 응답엔 있음 | 있음 (자동 생성) |

### 8-4. 마이그레이션 (alembic)

> **모델(코드)을 바꿨다고 실제 DB가 자동으로 바뀌지 않습니다.** 설계도 변경 공사를 별도로 해야 합니다.

```
모델 수정 ─► 변경 이력 파일 생성 ─► DB에 적용
            alembic revision --autogenerate -m "add phone"
                                  ─► alembic upgrade head
```

| 명령 | 의미 |
|---|---|
| `alembic revision --autogenerate -m "메시지"` | 모델과 DB 차이를 감지해 변경 스크립트 생성 |
| `alembic upgrade head` | 최신 상태까지 DB 변경 적용 |
| `alembic downgrade -1` | 한 단계 되돌리기 |
| `alembic history` | 변경 이력 확인 |

**기획자 번역:** 개발자가 "마이그레이션 필요해요"라고 하면 = **컬럼/테이블 구조가 바뀌어서 DB 공사가 필요**하다는 뜻. 기존 데이터가 있으면 신중해야 하는 작업입니다.

---

## 9. CRUD (Ch.12)

### 한 줄 정의
DB를 실제로 조작하는 **4가지 기본 업무** 함수 모음.

```python
from sqlalchemy import select

# Create: 입금/개설
async def create_account(db, body: AccountCreate) -> Account:
    account = Account(name=body.name, email=body.email,
                      hashed_password=hash_password(body.password))
    db.add(account)            # 접수대에 올림 (아직 확정 아님)
    await db.commit()          # 확정: 금고에 보관
    await db.refresh(account)  # DB가 부여한 id 등을 다시 읽음
    return account

# Read (목록)
async def get_accounts(db, skip: int = 0, limit: int = 10):
    result = await db.execute(select(Account).offset(skip).limit(limit))
    return result.scalars().all()

# Read (단건)
async def get_account(db, account_id: int):
    result = await db.execute(select(Account).where(Account.id == account_id))
    return result.scalars().first()      # 없으면 None

# Update
async def update_account(db, account: Account, body: AccountUpdate):
    data = body.model_dump(exclude_unset=True)   # 보낸 항목만 추림
    for key, value in data.items():
        setattr(account, key, value)
    await db.commit()
    await db.refresh(account)
    return account

# Delete
async def delete_account(db, account: Account):
    await db.delete(account)
    await db.commit()
```

### 핵심 용어

| 코드 | 의미 |
|---|---|
| `db.add()` | 변경 대기열에 올림 |
| `db.commit()` | **실제 DB에 반영 (확정)** |
| `db.rollback()` | 변경 취소 (에러 시) |
| `db.refresh()` | DB 최신값 다시 읽기 |
| `select().where()` | 조건 조회 (SQL의 SELECT ... WHERE) |
| `.scalars().first()` | 결과 중 첫 번째 |
| `.scalars().all()` | 결과 전부 리스트로 |

### 트랜잭션 개념 (중요)
여러 작업을 묶어서 **전부 성공해야 확정, 하나라도 실패하면 전부 취소**.
계좌이체에서 "출금은 됐는데 입금이 안 된 사고"를 막는 원리입니다.

### 라우터에서 CRUD 연결하기 (완성형)

```python
@router.put("/accounts/{account_id}", response_model=AccountResponse)
async def update(account_id: int, body: AccountUpdate, db=Depends(get_db)):
    account = await crud.get_account(db, account_id)
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")
    return await crud.update_account(db, account, body)
```

패턴: **조회 → 없으면 404 → 있으면 처리 → 응답**. 거의 모든 수정/삭제 API가 이 틀입니다.

---

## 10. 의존성 주입 `Depends` (보충)

### 한 줄 정의
함수가 필요로 하는 **준비물(DB 세션, 로그인 사용자 등)을 FastAPI가 대신 챙겨서 넣어주는** 기능.

```python
async def get_db():
    async with async_session() as session:
        yield session

@router.get("/accounts")
async def list_all(db: AsyncSession = Depends(get_db)):   # db를 자동으로 받음
    ...
```

| 비유 | 설명 |
|---|---|
| 열쇠 대여소 | 창구 직원이 일할 때마다 대여소에서 열쇠를 받고, 끝나면 반납 |

활용 범위: DB 세션, 로그인 사용자 확인(인증), 공통 검증 등. 같은 준비물을 여러 API에서 쓸 때 코드 중복을 막아줍니다. 테스트에서는 이 준비물을 **가짜로 교체**할 수 있어 유용합니다(12장).

---

## 11. 비동기화 (Ch.13)

### 동기 vs 비동기

```
[동기]   손님A: 접수 → (금고 갔다 올 때까지 멍하니 대기) → 완료
         손님B: ────────────────── 대기 ──────────────────► 시작

[비동기] 손님A: 접수 → (금고 가는 동안 양보) ─────────► 완료
         손님B:        접수 → (금고 가는 동안 양보) ──► 완료
```

- 대기 시간의 대부분은 **DB, 외부 API, 파일 I/O**처럼 "기다리는 일"
- 기다리는 동안 다른 요청을 처리하면 **같은 서버로 더 많은 사용자**를 감당

### 문법 규칙

| 규칙 | 설명 |
|---|---|
| `async def` | 비동기 함수 선언 |
| `await` | 기다려야 하는 작업 앞에 붙임. `async def` 안에서만 가능 |
| 드라이버도 비동기용 | `aiomysql`, `asyncpg`, `aiosqlite` 등 |
| 세션도 비동기용 | `AsyncSession`, `create_async_engine` |

### 흔한 실수

| 실수 | 결과 |
|---|---|
| `await`를 빼먹음 | 결과 대신 코루틴 객체가 반환되어 오류/경고 |
| 비동기 함수 안에서 오래 걸리는 동기 코드 실행 | 전체 서버가 멈춘 듯 느려짐 |
| 동기 DB 드라이버와 섞어 씀 | 오류 또는 이점 없음 |

### 기획자 관점
"비동기로 바꿨다" = **기능 변경이 아니라 성능/동시성 개선**. 화면에서 보이는 기능은 같습니다.

---

## 12. 유닛 테스트 (Ch.14)

### 한 줄 정의
**가짜 손님이 은행에 와서 업무를 자동으로 해보고, 결과가 예상과 같은지 확인**하는 코드.

### 도구
- `pytest`: 테스트 실행기
- `httpx.AsyncClient`: 가짜 손님 (비동기 API 호출)
- `pytest-asyncio`: pytest에서 async 테스트 허용
- 테스트용 DB: 보통 **SQLite 메모리 DB** 등으로 실제 DB와 분리

### 테스트 코드 예시

```python
import pytest
from httpx import AsyncClient, ASGITransport
from main import app

@pytest.mark.asyncio
async def test_create_account():
    async with AsyncClient(transport=ASGITransport(app=app),
                           base_url="http://test") as client:
        response = await client.post("/accounts",
                                     json={"name": "예림", "email": "a@b.com",
                                           "password": "pass1234!"})
    assert response.status_code == 201
    assert response.json()["name"] == "예림"
    assert "password" not in response.json()     # 민감정보 미노출 확인
```

### 테스트용 DB로 교체: dependency_overrides

```python
async def override_get_db():
    async with TestSession() as session:     # 테스트 전용 DB 세션
        yield session

app.dependency_overrides[get_db] = override_get_db
```

실제 금고 대신 **연습용 금고**를 끼워 넣는 것. 이것이 10장 `Depends`가 중요한 이유입니다.

### 테스트 설계 패턴 (Given-When-Then)

| 단계 | 의미 | 예 |
|---|---|---|
| Given | 준비 | 계좌 하나 생성되어 있음 |
| When | 실행 | `GET /accounts/1` 호출 |
| Then | 검증 | 200, name == "예림" |

### 기획 연결: 인수 조건 → 테스트 케이스

| 인수 조건 (기획서) | 테스트 |
|---|---|
| 이메일 형식이 아니면 가입 불가 | `email="abc"` → 422 확인 |
| 이미 가입된 이메일은 가입 불가 | 같은 이메일 2회 → 400/409 확인 |
| 응답에 비밀번호가 없어야 함 | `"password" not in response.json()` |
| 없는 계좌 조회 시 안내 | 존재하지 않는 id → 404 |

> 기획서의 인수 조건이 구체적일수록 테스트 작성이 쉬워집니다.

### 실행

```bash
pytest -v          # 모든 테스트 실행, 상세 출력
pytest tests/test_account.py::test_create_account   # 하나만 실행
```

---

## 13. 배포 개요 (Ch.15~17)

```
로컬 개발 ─► Docker 이미지 빌드 ─► 레지스트리(저장소)에 올림 ─► 클라우드에서 실행
```

| 단계 | 은행 비유 |
|---|---|
| Docker 이미지 빌드 | 이동식 건물 제작 |
| 레지스트리 push | 건물 설계 보관소에 등록 |
| 클라우드 실행 | 번화가에 건물 설치, 영업 시작 |

### 배포 시 달라지는 것

| 항목 | 로컬 | 배포 |
|---|---|---|
| DB | 내 PC의 컨테이너 | 관리형 DB (AWS RDS, GCP Cloud SQL 등) |
| 비밀정보 | `.env` 파일 | 클라우드의 시크릿/환경변수 관리 |
| 접속 주소 | localhost | 도메인/로드밸런서 |
| 보안 | 신경 덜 씀 | HTTPS, 방화벽(보안그룹), 접근 권한(IAM) 필수 |
| 로그 | 터미널 | 클라우드 로그 서비스 |

### AWS / GCP 서비스 대응 (대표 예)

| 역할 | AWS | GCP |
|---|---|---|
| 컨테이너 이미지 저장 | ECR | Artifact Registry |
| 컨테이너 실행 | ECS(Fargate) / EC2 | Cloud Run / GCE |
| 관리형 DB | RDS | Cloud SQL |
| 비밀 관리 | Secrets Manager | Secret Manager |

> 책에서 다루는 구체적 서비스와 화면은 버전에 따라 달라질 수 있으니, 실습 시 **공식 문서의 최신 절차**를 함께 확인하세요.

---

## 14. 기획자 ↔ 개발자 소통 사전

### 개발자가 하는 말 번역

| 개발자 | 의미 |
|---|---|
| "엔드포인트 추가할게요" | 새 URL(창구) 하나 만든다 |
| "스키마 바꿔야 해요" | API 입력/출력 항목이 바뀐다 |
| "모델 수정하고 마이그레이션 돌릴게요" | DB 구조 변경 공사 |
| "422 나와요" | 보낸 데이터가 양식과 안 맞음 |
| "500 나와요" | 서버 내부 오류, 로그 확인 필요 |
| "N+1 문제가 있어요" | 목록 조회 시 DB를 불필요하게 많이 호출하는 성능 문제 |
| "컨테이너 다시 빌드해요" | 이동식 건물 재조립 |
| "스웨거에서 확인하세요" | `/docs` 화면에서 직접 눌러볼 수 있음 |

### 기능 하나를 기획할 때 채울 6줄 (개발 착수용)

| # | 기획서 항목 | 개발 대응 |
|---|---|---|
| 1 | 화면에서 필요한 동작 목록 | 라우터 (URL + 메서드) |
| 2 | 입력 항목 / 형식 / 필수 | 요청 스키마 |
| 3 | 출력 항목 | 응답 스키마 |
| 4 | 저장할 데이터 (변수정의서) | DB 모델 |
| 5 | 등록/조회/수정/삭제 중 무엇 | CRUD |
| 6 | 인수 조건 / 예외 상황 | 테스트, 에러 코드 |

### API 명세서 템플릿

```
[계좌 개설]
- URL: POST /accounts
- 인증: 불필요
- 요청 Body: name(필수, 1~100자), email(필수, 이메일 형식), password(필수, 8자 이상)
- 성공 응답: 201, {id, name, email}
- 실패 응답:
    422: 입력 형식 오류
    409: 이미 가입된 이메일
```

---

## 15. 자주 만나는 오류 모음

| 증상 | 원인 | 확인 |
|---|---|---|
| `Not Found` (404) | URL 오타, 메서드 불일치, 라우터 미등록 | `/docs`에 해당 API가 보이는지 |
| `422 Unprocessable Entity` | 요청 양식 불일치 | 응답의 `detail.loc` 확인 |
| `500 Internal Server Error` | 서버 코드/DB 오류 | 서버 로그 |
| `ModuleNotFoundError` | 패키지 미설치, 경로 문제 | 설치/실행 위치 확인 |
| DB 연결 거부 | DB 컨테이너 미기동, 호스트명 오류 | 도커에서는 `localhost` 아닌 **서비스 이름** 사용 |
| 컬럼이 없다는 오류 | 모델은 바꿨는데 마이그레이션 미적용 | `alembic upgrade head` |
| `coroutine was never awaited` | `await` 누락 | 비동기 함수 호출부 확인 |
| 응답에 `password`가 노출됨 | `response_model` 미지정 | 응답 스키마 지정 |
| CORS 오류 (브라우저) | 프론트 도메인 허용 안 됨 | `CORSMiddleware` 설정 |

### CORS 한 줄 설명
브라우저가 "다른 도메인의 서버"로 요청을 보낼 때 서버가 허용했는지 검사하는 보안 규칙. 프론트(예: localhost:3000)가 백엔드(localhost:8000)를 호출하면 백엔드에서 허용 설정이 필요합니다.

---

## 16. 복습 체크리스트

- [ ] FastAPI를 "창구 직원"으로 한 문장 설명할 수 있다
- [ ] 요청이 라우터 → 요청스키마 → CRUD → 모델/DB → 응답스키마로 흐르는 것을 그릴 수 있다
- [ ] 스키마와 모델이 왜 분리되어 있는지 설명할 수 있다
- [ ] 변수정의서 한 행을 `Column` 한 줄로 바꿀 수 있다
- [ ] 404 / 422 / 500의 의미를 구분할 수 있다
- [ ] 마이그레이션이 왜 필요한지 설명할 수 있다
- [ ] 동기/비동기 차이를 은행 비유로 설명할 수 있다
- [ ] 인수 조건을 테스트 케이스로 바꿀 수 있다
- [ ] 기능 하나의 API 명세서를 직접 쓸 수 있다

---

## 부록: 공부 순서 추천

1. 0장, 1장 (숲) → 그림을 손으로 한 번 그려보기
2. 4장 Hello World를 직접 실행해 `/docs` 열어보기
3. 6~9장을 "계좌 개설" 하나로 끝까지 따라가기
4. 내 도메인(헬스케어) 변수정의서 한 개를 골라 스키마 + 모델로 변환해 보기
5. 12장 테스트로 인수 조건 확인해 보기
6. Docker_학습노트.md로 환경/배포 이해
