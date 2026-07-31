# CHẠM — MASTER BUILD PLAN FOR CODEX

## 0. Mục đích tài liệu

Tài liệu này là hướng dẫn đầy đủ để Codex xây dựng sản phẩm web **CHẠM** theo từng giai đoạn, từ prototype offline đến multiplayer thời gian thực, sau đó mới mở rộng sang chế độ đấu vật và AI.

Codex phải thực hiện tuần tự từng phase. Không được tự ý làm trước các phase sau khi phase hiện tại chưa hoàn thành, chưa test và chưa được nghiệm thu.

---

# 1. Tầm nhìn sản phẩm

## 1.1. Tên sản phẩm

**CHẠM**

## 1.2. Mô tả một câu

Một sinh vật mềm sống trong màn hình, cho phép nhiều người đang online chạm, bóp, kéo và làm biến dạng cùng một vật thể theo thời gian thực.

## 1.3. Trải nghiệm cốt lõi

Người A chạm vào Khối trên thiết bị A.

Ngay lập tức:

- Khối trên thiết bị A lõm xuống.
- Dữ liệu thao tác được gửi lên server.
- Người B đang cùng phòng nhận được sự kiện.
- Khối trên thiết bị B lõm xuống tại vị trí tương ứng.
- Thiết bị B phát âm thanh hoặc rung nhẹ nếu được bật.

## 1.4. Giá trị sản phẩm

- Không cần học luật phức tạp.
- Không cần chat.
- Không cần biết danh tính người còn lại.
- Tạo cảm giác có người thật đang tương tác ở đầu bên kia.
- Có thể dùng để thư giãn, nghịch, giao tiếp tối giản hoặc phát triển thành game.

## 1.5. Nguyên tắc sản phẩm

1. Một hành động chính: chạm.
2. Phản hồi tức thời.
3. Tối giản giao diện.
4. Không bắt đăng ký ở bản đầu.
5. Không có quảng cáo ở prototype.
6. Không thêm AI vào luồng realtime.
7. Không dùng AI để xử lý vật lý.
8. Multiplayer phải hoạt động ngay cả khi AI bị tắt.
9. Không lưu dữ liệu cá nhân không cần thiết.
10. Mỗi phase phải có tiêu chí nghiệm thu rõ ràng.

---

# 2. Phạm vi MVP

## 2.1. MVP phải có

- Web app responsive.
- Chạy trên desktop và mobile browser.
- Một Khối mềm nằm giữa màn hình.
- Chạm làm Khối lõm.
- Kéo tạo chuỗi biến dạng.
- Khối tự đàn hồi về trạng thái cũ.
- Âm thanh phản hồi.
- Rung nhẹ nếu thiết bị hỗ trợ.
- Tạo phòng bằng mã.
- Vào phòng bằng mã.
- Tối đa 8 người mỗi phòng.
- Hiển thị số người đang online.
- Truyền tương tác chạm theo thời gian thực.
- Xử lý mất kết nối và kết nối lại.
- Có chế độ debug.
- Có test.
- Có hướng dẫn chạy local và deploy.

## 2.2. MVP chưa làm

- Đăng nhập.
- Hồ sơ người dùng.
- Chat.
- Ghép người lạ.
- Bảng xếp hạng.
- Đấu vật.
- Vẽ tự do.
- AI tạo nội dung.
- AI phân loại hành vi.
- Database lâu dài.
- App native.
- App Store hoặc Google Play.
- Hàng trăm người trong cùng một phòng.
- Đồng bộ vật lý tuyệt đối từng pixel.

---

# 3. Công nghệ bắt buộc

## 3.1. Frontend

- TypeScript.
- Vite.
- Phaser 3.
- HTML/CSS tối giản.
- Pointer Events hoặc input tương đương được Phaser hỗ trợ.
- Responsive canvas.
- Mobile-first.

## 3.2. Backend

- Node.js.
- TypeScript.
- Socket.IO.
- Zod.
- Server authoritative cho room state.
- In-memory room storage ở MVP.

## 3.3. Testing và chất lượng

- Vitest.
- Playwright.
- ESLint.
- Prettier.
- TypeScript strict mode.
- Không bỏ qua type error.
- Không dùng `any` trừ khi có giải thích rõ ràng.

## 3.4. Package manager

Ưu tiên:

- pnpm workspace.

Nếu môi trường không hỗ trợ pnpm thì dùng npm workspace, nhưng phải giữ cấu trúc monorepo.

---

# 4. Cấu trúc repository

```text
cham/
├── apps/
│   ├── client/
│   │   ├── public/
│   │   │   └── audio/
│   │   ├── src/
│   │   │   ├── game/
│   │   │   │   ├── BlobScene.ts
│   │   │   │   ├── BlobModel.ts
│   │   │   │   ├── BlobRenderer.ts
│   │   │   │   ├── deformation.ts
│   │   │   │   └── coordinates.ts
│   │   │   ├── network/
│   │   │   │   ├── socket.ts
│   │   │   │   ├── remoteEvents.ts
│   │   │   │   └── connectionState.ts
│   │   │   ├── audio/
│   │   │   │   ├── AudioManager.ts
│   │   │   │   └── feedbackMapping.ts
│   │   │   ├── haptics/
│   │   │   │   └── HapticsManager.ts
│   │   │   ├── ui/
│   │   │   │   ├── RoomPanel.ts
│   │   │   │   ├── StatusBadge.ts
│   │   │   │   └── SettingsPanel.ts
│   │   │   ├── main.ts
│   │   │   └── styles.css
│   │   └── tests/
│   │
│   └── server/
│       ├── src/
│       │   ├── rooms/
│       │   │   ├── RoomManager.ts
│       │   │   └── roomCode.ts
│       │   ├── validation/
│       │   │   └── eventSchemas.ts
│       │   ├── rate-limit/
│       │   │   └── TouchRateLimiter.ts
│       │   ├── socket/
│       │   │   └── handlers.ts
│       │   ├── config.ts
│       │   └── index.ts
│       └── tests/
│
├── packages/
│   └── shared/
│       ├── src/
│       │   ├── events.ts
│       │   ├── schemas.ts
│       │   ├── constants.ts
│       │   └── index.ts
│       └── package.json
│
├── docs/
│   ├── PRODUCT.md
│   ├── TECHNICAL_SPEC.md
│   ├── EVENTS.md
│   ├── TEST_PLAN.md
│   └── DEPLOYMENT.md
│
├── AGENTS.md
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── README.md
└── .env.example
```

---

# 5. Quy tắc bắt buộc cho Codex

Tạo file `AGENTS.md` với nội dung tương đương:

```md
# Project rules

- Use TypeScript strict mode.
- Do not introduce dependencies without explaining why.
- Keep shared client/server event types in packages/shared.
- Validate every payload received from clients.
- Do not trust client-provided room, force, timestamp or identity data.
- Do not implement features outside the active phase.
- Keep modules small and focused.
- Do not place secrets in client code.
- Preserve mobile browser performance.
- Avoid unnecessary re-renders and allocations in the game loop.
- Add tests for every new server handler and important pure function.
- Run lint, typecheck, unit tests and build before finishing.
- Report any failure honestly.
- Never claim completion when tests fail.
- Summarize changed files after each task.
- Provide manual verification steps after each phase.
```

---

# 6. Shared data model

## 6.1. Touch event

```ts
export type TouchPhase = "start" | "move" | "end";

export type TouchEventPayload = {
  eventId: string;
  roomId: string;
  senderId: string;
  phase: TouchPhase;
  x: number;
  y: number;
  intensity: number;
  durationMs: number;
  clientTimestamp: number;
};
```

## 6.2. Presence

```ts
export type PresenceState = {
  roomId: string;
  participantCount: number;
  connected: boolean;
};
```

## 6.3. Room response

```ts
export type RoomJoinResponse =
  | {
      ok: true;
      roomId: string;
      clientId: string;
      participantCount: number;
    }
  | {
      ok: false;
      code:
        | "ROOM_NOT_FOUND"
        | "ROOM_FULL"
        | "INVALID_ROOM_CODE"
        | "RATE_LIMITED"
        | "SERVER_ERROR";
      message: string;
    };
```

## 6.4. Validation limits

- `x`: từ 0 đến 1.
- `y`: từ 0 đến 1.
- `intensity`: từ 0 đến 1.
- `durationMs`: từ 0 đến 5000.
- `roomId`: 6 ký tự chữ cái in hoa và số.
- `eventId`: UUID hoặc ID có entropy tương đương.
- Payload phải có kích thước nhỏ.
- Server không chấp nhận trường thừa nếu không cần thiết.

---

# 7. Cơ chế Khối mềm

## 7.1. Mô hình

Khối là một vòng gồm 48 điểm điều khiển.

Mỗi điểm có:

```ts
type BlobPoint = {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
};
```

## 7.2. Cập nhật vật lý

Mỗi frame:

```text
springForce = basePosition - currentPosition
velocity += springForce * springStrength
velocity *= damping
position += velocity
```

## 7.3. Khi chạm

1. Chuyển tọa độ pointer thành tọa độ local của Khối.
2. Tìm các điểm gần vị trí chạm.
3. Tính falloff theo khoảng cách.
4. Đẩy điểm theo hướng vào tâm hoặc theo vector thao tác.
5. Truyền một phần lực sang điểm lân cận.
6. Giới hạn biên độ biến dạng.
7. Cho Khối trở lại bằng spring và damping.

## 7.4. Yêu cầu trải nghiệm

- Chạm nhẹ: lõm nhẹ.
- Chạm mạnh: lõm sâu hơn.
- Kéo: tạo gợn liên tục.
- Không làm mesh nổ.
- Không để điểm vượt quá giới hạn.
- Không rung giật khi chạm nhanh.
- Duy trì khoảng 60 FPS trên mobile tầm trung.
- Không tạo object mới mỗi frame nếu có thể tránh.

---

# 8. Kiến trúc realtime

```text
Client A
  ↓ local deformation immediately
  ↓ emit touch event
Socket.IO server
  ↓ validate
  ↓ rate limit
  ↓ broadcast to room except sender
Client B/C/D
  ↓ receive event
  ↓ interpolate if needed
  ↓ apply remote deformation
  ↓ optional sound and haptic
```

## 8.1. Quy tắc quan trọng

- Client local phản hồi ngay, không chờ server.
- Server không gửi event trở lại chính sender.
- `touch:move` dùng volatile event.
- `touch:start` và `touch:end` dùng event đáng tin cậy.
- Giới hạn move event khoảng 25 lần/giây.
- Không gửi dữ liệu ở mỗi frame.
- Event quá cũ phải bị loại bỏ.
- Event trùng ID phải bị bỏ qua.
- Khi reconnect, không phát lại hàng loạt move event cũ.
- Room tự xóa khi không còn người.

---

# 9. PHASE 0 — KHỞI TẠO VÀ ĐẶC TẢ

## Mục tiêu

Tạo repository, workspace, tài liệu và công cụ kiểm tra.

## Nhiệm vụ

- Khởi tạo monorepo.
- Tạo client, server, shared package.
- Tạo TypeScript strict config.
- Thêm lint, formatter, unit test.
- Tạo các file docs.
- Tạo `AGENTS.md`.
- Tạo `.env.example`.
- Tạo README hướng dẫn chạy.
- Không viết gameplay hoặc networking thật ở phase này.

## Tiêu chí nghiệm thu

- `pnpm install` chạy thành công.
- `pnpm lint` chạy thành công.
- `pnpm typecheck` chạy thành công.
- `pnpm test` chạy thành công.
- `pnpm build` chạy thành công.
- Client hiển thị trang placeholder.
- Server có endpoint health check.
- Shared package import được từ client và server.

## Prompt cho Codex

```text
Read this entire specification before making changes.

Implement PHASE 0 only.

Create a TypeScript monorepo for the CHẠM web product with:
- apps/client using Vite
- apps/server using Node.js
- packages/shared
- pnpm workspace
- TypeScript strict mode
- ESLint
- Prettier
- Vitest
- basic build scripts
- basic health endpoint on the server
- placeholder client page
- AGENTS.md
- docs/PRODUCT.md
- docs/TECHNICAL_SPEC.md
- docs/EVENTS.md
- docs/TEST_PLAN.md
- docs/DEPLOYMENT.md
- .env.example
- README.md

Do not implement Phaser gameplay, Socket.IO rooms, sound, haptics or AI.

Before finishing:
1. Run install.
2. Run lint.
3. Run typecheck.
4. Run tests.
5. Run build.
6. Report every command result.
7. List all changed files.
8. Explain how to run client and server locally.
```

---

# 10. PHASE 1 — KHỐI MỀM OFFLINE

## Mục tiêu

Tạo một Khối mềm có thể chạm và kéo trên cùng thiết bị.

## Nhiệm vụ

- Cài Phaser 3.
- Tạo game canvas full screen.
- Tạo Khối bằng 48 điểm.
- Vẽ đường cong mượt.
- Thêm spring và damping.
- Xử lý pointer down, move, up.
- Chuẩn hóa tọa độ.
- Ngăn browser scroll trong vùng game.
- Có debug toggle.
- Viết test cho coordinate normalization và falloff.

## Tiêu chí nghiệm thu

- Chạm đâu lõm đó.
- Kéo tạo biến dạng liên tục.
- Khối trở lại tự nhiên.
- Không crash khi spam chạm.
- Không scroll trang khi kéo.
- Responsive.
- Chạy được bằng chuột và touch.
- FPS debug hoạt động.
- Test qua.

## Prompt cho Codex

```text
Implement PHASE 1 only.

Read AGENTS.md and all docs first.

Requirements:
- Add Phaser 3 to the client.
- Create a full-screen responsive game canvas.
- Render one soft circular blob using 48 perimeter control points.
- Use spring and damping forces.
- On pointer down or drag, deform nearby points inward.
- Support mouse and touch.
- Normalize pointer coordinates.
- Prevent page scrolling and unwanted zoom gestures inside the game area.
- Add a debug toggle showing FPS, normalized pointer coordinates and affected point count.
- Add unit tests for coordinate normalization and deformation falloff.
- Do not add networking, sound, haptics, rooms, persistence or AI.

Acceptance:
- The blob deforms at the touched location.
- Dragging creates continuous deformation.
- The blob returns smoothly.
- The mesh remains stable under rapid input.
- The client builds and runs on desktop and mobile browsers.

Before finishing:
- run lint
- run typecheck
- run tests
- run build
- list changed files
- provide manual verification steps
```

---

# 11. PHASE 2 — ÂM THANH VÀ RUNG

## Mục tiêu

Tạo phản hồi đa giác quan.

## Nhiệm vụ

- Thêm 3 âm thanh chạm local.
- Mapping intensity sang volume.
- Random pitch nhẹ.
- Haptic bằng feature detection.
- Toggle sound.
- Toggle haptic.
- Throttle rung khi kéo.
- Không lỗi nếu browser không hỗ trợ rung.
- Không autoplay trước tương tác đầu tiên.

## Tiêu chí nghiệm thu

- Chạm nhẹ và mạnh nghe khác nhau.
- Không vỡ âm thanh khi chạm nhanh.
- Có thể tắt âm.
- Có thể tắt rung.
- Safari/Chrome không crash.
- Thiết bị không hỗ trợ rung vẫn hoạt động.

## Prompt cho Codex

```text
Implement PHASE 2 only.

Add a sensory feedback layer:
- Three locally bundled touch sounds.
- Map touch intensity to sound volume.
- Add small randomized pitch variation.
- Add optional haptic feedback using feature detection.
- Add sound and haptic toggles.
- Throttle haptics during continuous dragging.
- Handle browser autoplay restrictions correctly.
- Keep audio assets local.
- Add tests for intensity-to-feedback mapping.

Do not add networking, rooms, accounts or AI.

Run lint, typecheck, tests and build before finishing.
Document browser limitations.
```

---

# 12. PHASE 3 — MULTIPLAYER ROOM CƠ BẢN

## Mục tiêu

Cho nhiều thiết bị cùng vào một phòng.

## Nhiệm vụ

- Thêm Socket.IO client và server.
- Tạo room code 6 ký tự.
- Tạo phòng.
- Tham gia phòng.
- Rời phòng.
- Giới hạn 8 người.
- Hiển thị connection status.
- Hiển thị participant count.
- Validation bằng Zod.
- Rate limit cơ bản.
- Test server handlers.

## Tiêu chí nghiệm thu

- A tạo phòng.
- B vào được bằng mã.
- Số người cập nhật đúng.
- Phòng đầy từ chối người thứ 9.
- Mã sai bị từ chối.
- Người thoát làm participant count giảm.
- Room rỗng được xóa.

## Prompt cho Codex

```text
Implement PHASE 3 only.

Add realtime room infrastructure using Socket.IO.

Requirements:
- Node.js and TypeScript server.
- Shared typed event contracts in packages/shared.
- Zod validation for all incoming client payloads.
- Create a room with a six-character code.
- Join a room.
- Leave a room.
- Maximum eight clients per room.
- Show connection status.
- Show participant count.
- Handle disconnect.
- Delete empty rooms.
- Reject malformed room codes and invalid payloads.
- Add basic per-client rate limiting.
- Do not send touch events yet.
- Do not add authentication, persistence, matchmaking, chat or AI.

Tests:
- room creation
- room join
- room leave
- invalid room
- full room
- disconnect cleanup
- empty room deletion
```

---

# 13. PHASE 4 — TRUYỀN TƯƠNG TÁC CHẠM

## Mục tiêu

A chạm, B thấy Khối lõm.

## Nhiệm vụ

- Định nghĩa touch event shared.
- Gửi start, move, end.
- Broadcast trừ sender.
- Local feedback ngay lập tức.
- Remote deformation khi nhận event.
- Chuẩn hóa tọa độ.
- Move event tối đa 25 lần/giây.
- Move event dùng volatile.
- Validate intensity và duration.
- Không tin senderId từ client.
- Server gán identity dựa trên socket.

## Tiêu chí nghiệm thu

- Hai trình duyệt cùng phòng.
- A chạm, B thấy lõm.
- B chạm, A thấy lõm.
- Sender không bị áp dụng event hai lần.
- Invalid payload bị bỏ.
- Spam bị giới hạn.
- Không gửi move quá 25 lần/giây.

## Prompt cho Codex

```text
Implement PHASE 4 only.

Add realtime touch synchronization.

Requirements:
- Define typed touch events in packages/shared.
- Support touch:start, touch:move and touch:end.
- Apply local deformation immediately.
- Send events to the server.
- Validate every payload.
- The server must derive sender identity from the socket.
- Broadcast to other room members only.
- Do not echo the event to the sender.
- Normalize x and y to 0..1.
- Clamp intensity to 0..1.
- Throttle outgoing touch:move events to 25 per second.
- Use volatile delivery for move events.
- Keep start and end reliable.
- Add tests for broadcasting, validation, throttling and sender exclusion.

Do not add interpolation, reconnect replay, AI or game modes yet.
```

---

# 14. PHASE 5 — LÀM MƯỢT MẠNG

## Mục tiêu

Giảm giật và xử lý mạng yếu.

## Nhiệm vụ

- Event ID.
- Duplicate suppression.
- Bỏ event quá cũ.
- Remote interpolation.
- Offline state.
- Reconnecting state.
- Không buffer move event cũ.
- Không phát lại stale events sau reconnect.
- Metrics debug: ping, dropped events.
- Test out-of-order events.

## Tiêu chí nghiệm thu

- Mạng yếu nhẹ vẫn trông tự nhiên.
- Event trùng không lặp hiệu ứng.
- Event quá cũ không chạy.
- Mất mạng vẫn chạm local được.
- Reconnect không tạo bão sự kiện.
- UI báo trạng thái rõ.

## Prompt cho Codex

```text
Implement PHASE 5 only.

Improve realtime interaction quality.

Add:
- event IDs
- duplicate suppression
- stale event rejection
- remote event interpolation
- out-of-order event handling
- offline and reconnecting UI states
- prevention of stale movement replay after reconnect
- debug metrics for ping and dropped events

Rules:
- local touch feedback must always remain immediate
- do not persist movement history
- do not replay old move events
- keep networking logic separate from rendering logic

Add automated tests for:
- duplicate events
- stale events
- out-of-order events
- reconnect cleanup
```

---

# 15. PHASE 6 — MOBILE POLISH VÀ ACCESSIBILITY

## Mục tiêu

Làm prototype dùng được thật trên điện thoại.

## Nhiệm vụ

- Safe area cho iPhone.
- Responsive portrait và landscape.
- Không chọn text.
- Không double-tap zoom trong game.
- Giảm chuyển động nếu user bật reduced motion.
- Nút đủ lớn.
- Contrast đủ đọc.
- Sound/haptic settings lưu local.
- Pause khi tab background.
- Resume an toàn.
- Battery-conscious.
- Không rung khi app ở background.

## Tiêu chí nghiệm thu

- iPhone Safari.
- Android Chrome.
- Desktop Chrome.
- Không tràn màn hình.
- Không mất trạng thái room khi đổi orientation nếu kết nối còn.
- Background và resume không crash.

## Prompt cho Codex

```text
Implement PHASE 6 only.

Polish the existing MVP for mobile browsers and accessibility.

Requirements:
- support safe-area insets
- responsive portrait and landscape layouts
- disable unwanted text selection and browser gestures in the game surface
- respect prefers-reduced-motion
- persist sound and haptic preferences locally
- pause nonessential animation in background tabs
- resume safely
- never trigger haptics while backgrounded
- ensure buttons meet reasonable touch target sizes
- improve keyboard accessibility for room controls

Do not add new product features.
```

---

# 16. PHASE 7 — OBSERVABILITY VÀ BẢO MẬT CƠ BẢN

## Mục tiêu

Chuẩn bị cho bản public test.

## Nhiệm vụ

- Health endpoint.
- Structured logs.
- Payload size limit.
- Connection limit.
- Rate limit.
- CORS config.
- Environment config.
- Không log nội dung tương tác chi tiết lâu dài.
- Không log IP toàn phần nếu không cần.
- Room expiry.
- Basic abuse protection.
- Error boundary ở client.
- Server shutdown an toàn.

## Tiêu chí nghiệm thu

- Payload quá lớn bị từ chối.
- Spam không làm server crash.
- Room hết hạn.
- Config qua env.
- Không có secret trong client bundle.
- Server shutdown không làm hỏng process.

## Prompt cho Codex

```text
Implement PHASE 7 only.

Prepare the MVP for a small public test.

Add:
- structured server logs
- payload size limits
- connection limits
- improved rate limiting
- configurable CORS
- environment-based configuration
- room expiration
- graceful shutdown
- client error boundary
- production-safe error messages
- health and readiness endpoints

Privacy rules:
- do not persist raw touch events
- do not store unnecessary personal data
- do not expose internal stack traces to clients
- do not place secrets in frontend code

Add tests where practical.
```

---

# 17. PHASE 8 — DEPLOYMENT

## Mục tiêu

Đưa sản phẩm lên môi trường test công khai.

## Nhiệm vụ

- Production build.
- Dockerfile cho server.
- Static build cho client.
- WSS.
- HTTPS.
- Env docs.
- Deployment docs.
- Smoke test.
- Basic load test cho 8 người/phòng.
- README public test.

## Tiêu chí nghiệm thu

- Có URL web.
- Hai thiết bị khác mạng vào cùng phòng.
- Tương tác realtime hoạt động.
- HTTPS và WSS.
- Health check hoạt động.
- Server tự restart nếu crash tùy nền tảng.
- Không lỗi CORS.

## Prompt cho Codex

```text
Implement PHASE 8 only.

Prepare production deployment artifacts.

Requirements:
- production client build
- production server build
- Dockerfile for the server
- environment variable documentation
- HTTPS/WSS assumptions
- deployment guide
- smoke test script
- basic load test for multiple eight-user rooms
- clear rollback instructions

Do not choose a paid provider without documenting alternatives.
Do not hardcode deployment-specific secrets.
```

---

# 18. PHASE 9 — USER TESTING INSTRUMENTATION

## Mục tiêu

Đo xem sản phẩm có thực sự hấp dẫn không.

## Chỉ số

- Time to first touch.
- Time to first remote response.
- Session duration.
- Number of local touches.
- Number of remote touches received.
- Reply rate.
- Room join success.
- Reconnect count.
- Median latency.
- Sound toggle usage.
- Haptic toggle usage.
- Invite/share action.
- Error rate.

## Quy tắc riêng tư

- Không lưu raw touch path.
- Không lưu nội dung nhạy cảm.
- Không định danh thật.
- Có thể dùng session ID ngẫu nhiên.
- Metrics phải tổng hợp.

## Prompt cho Codex

```text
Implement PHASE 9 only.

Add privacy-conscious product analytics for prototype testing.

Track only aggregated or session-level events:
- session started
- first local touch
- first remote touch received
- room created
- room joined
- room join failed
- reconnect occurred
- sound preference changed
- haptic preference changed
- session ended

Do not store raw touch coordinates or full touch paths.
Do not collect names, emails or unnecessary identifiers.
Provide a documented analytics interface that can be disabled.
```

---

# 19. PHASE 10 — ĐẤU VẬT 1V1

Chỉ bắt đầu phase này sau khi MVP chạm từ xa đã được người dùng thử và có tín hiệu tích cực.

## Mục tiêu

Hai Khối mềm đẩy nhau khỏi vòng tròn.

## Luật cơ bản

- Hai người.
- Mỗi người điều khiển một Khối.
- Chạm phía sau Khối để đẩy.
- Giữ lâu để tích lực.
- Thả để lao tới.
- Ai ra khỏi vòng thua.
- Trận tối đa 30 giây.
- Server quyết định trạng thái chính.
- Không có bảng xếp hạng ở bản đầu.

## Yêu cầu kỹ thuật

- Server authoritative.
- Fixed simulation tick.
- Client prediction.
- State interpolation.
- Reconciliation.
- Server quyết định thắng thua.
- Không tin lực do client tự khai báo.
- Có giới hạn input rate.

## Prompt cho Codex

```text
Implement PHASE 10 only after all earlier phases pass.

Add a separate experimental 1v1 mode.

Rules:
- two players
- one soft blob per player
- circular arena
- touch behind the blob to apply forward force
- hold to charge within a server-defined limit
- release to move
- leaving the arena causes defeat
- maximum match duration: 30 seconds
- no ranking
- no inventory
- no chat

Networking:
- server authoritative
- fixed simulation tick
- client prediction
- interpolation
- reconciliation
- server decides victory
- client sends input intent, never final position or force outcome

Keep this mode isolated from the original shared-blob mode.
```

---

# 20. PHASE 11 — AI SAU MVP

AI không được chạy trong mỗi touch event.

## 20.1. AI có thể làm

- Phân loại phong cách tương tác sau phiên.
- Tạo mô tả tính cách của Khối.
- Tạo sự kiện cộng đồng.
- Gợi ý ghép người theo phong cách chơi.
- Tóm tắt hoạt động của Khối.
- Tạo prompt hoặc nội dung theo ngày.

## 20.2. AI không được làm

- Quyết định va chạm realtime.
- Quyết định vị trí Khối.
- Xử lý network sync.
- Quyết định thắng thua.
- Quản lý quyền truy cập.
- Thay thế validation.
- Tự duyệt nội dung nguy hiểm mà không có rule fallback.

## 20.3. Chế độ fallback

Khi AI lỗi:

- Khối vẫn chạm được.
- Multiplayer vẫn hoạt động.
- Dùng rule-based personality.
- Dùng sự kiện soạn sẵn.
- Không làm gián đoạn phiên chơi.
- Hiển thị thông báo nhẹ nếu cần.

---

# 21. Test plan tổng thể

## 21.1. Unit test

- Coordinate normalization.
- Deformation falloff.
- Spring update.
- Sound intensity mapping.
- Room code generation.
- Room join/leave.
- Validation.
- Rate limiting.
- Duplicate suppression.
- Stale event rejection.

## 21.2. Integration test

- Hai socket cùng phòng.
- Broadcast excluding sender.
- Disconnect cleanup.
- Full room.
- Invalid room.
- Reconnect.
- Event ordering.
- Server restart behavior.

## 21.3. End-to-end test

- A tạo phòng.
- B vào phòng.
- A chạm.
- B nhận.
- B chạm.
- A nhận.
- B đóng tab.
- A thấy participant count giảm.
- B reconnect.
- Không phát lại move cũ.

## 21.4. Manual mobile test

- iPhone Safari.
- Android Chrome.
- Wi-Fi chung.
- Hai mạng khác nhau.
- Mạng yếu.
- Xoay màn hình.
- Background app.
- Khóa màn hình.
- Spam nhiều ngón.
- Tắt âm.
- Tắt rung.
- Browser không hỗ trợ vibration.

---

# 22. Definition of Done cho mọi phase

Một phase chỉ được xem là hoàn thành khi:

1. Tất cả yêu cầu của phase đã triển khai.
2. Không làm thêm tính năng ngoài phạm vi.
3. Lint pass.
4. Typecheck pass.
5. Unit test pass.
6. Integration test liên quan pass.
7. Build pass.
8. Codex liệt kê file thay đổi.
9. Codex mô tả giới hạn còn tồn tại.
10. Có hướng dẫn kiểm thử thủ công.
11. Không có secret bị commit.
12. Không có lỗi nghiêm trọng đã biết bị che giấu.

---

# 23. Lệnh Codex phải chạy trước khi hoàn thành mỗi phase

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Khi có E2E:

```bash
pnpm test:e2e
```

Codex phải báo rõ:

- Lệnh nào chạy.
- Lệnh nào pass.
- Lệnh nào fail.
- Lý do fail.
- Không được nói “hoàn thành” nếu còn fail.

---

# 24. Format báo cáo sau mỗi phase

Codex phải trả về theo format:

```md
## Phase completed

### Implemented

- ...

### Files changed

- ...

### Validation

- lint: pass/fail
- typecheck: pass/fail
- tests: pass/fail
- build: pass/fail

### Manual verification

1. ...
2. ...

### Known limitations

- ...

### Recommended next phase

- ...
```

---

# 25. Master prompt để khởi động Codex

Dán prompt sau vào Codex sau khi đưa file này vào repository:

```text
You are building the CHẠM web product.

Read this entire Markdown specification and follow it as the source of truth.

Important rules:
- Work one phase at a time.
- Start with PHASE 0 only.
- Do not implement later phases early.
- Follow AGENTS.md.
- Keep TypeScript strict.
- Validate all client input on the server.
- Do not add AI to realtime touch processing.
- Do not add authentication, chat, persistence or matchmaking unless the active phase explicitly requires it.
- Run lint, typecheck, tests and build before claiming completion.
- Be honest about failures.
- Return the required phase completion report.

Begin with PHASE 0.
```

---

# 26. Prompt dùng để tiếp tục phase kế tiếp

Sau khi kiểm tra phase hiện tại, dùng:

```text
PHASE [NUMBER] has been manually reviewed and accepted.

Now implement PHASE [NEXT NUMBER] only.

Before coding:
1. Read the master specification.
2. Read AGENTS.md.
3. Inspect the current repository.
4. Do not rewrite working architecture without a strong reason.
5. Keep backward compatibility with completed phases.

Before finishing:
- run lint
- run typecheck
- run tests
- run build
- provide the required phase report
```

---

# 27. Tiêu chí quyết định có tiếp tục sản phẩm

Sau khi deploy MVP, thử với 10–20 người.

Tiếp tục khi:

- Phần lớn hiểu cách sử dụng trong dưới 30 giây.
- Người dùng nhận ra tương tác đến từ người thật.
- Người dùng chủ động chạm trả lại.
- Có người tự mời bạn bè.
- Phiên chơi kéo dài hơn một lần thử duy nhất.
- Độ trễ không phá trải nghiệm.
- Âm thanh và rung không gây khó chịu cho đa số.
- Có nhu cầu tự nhiên về thêm chế độ tương tác.

Không nên thêm AI hoặc đấu vật nếu người dùng chỉ nói:

- “Hiệu ứng đẹp.”
- “Khá vui.”
- Sau đó đóng ứng dụng và không quay lại.

---

# 28. Thứ tự thực hiện cuối cùng

```text
PHASE 0  — Repository và tài liệu
PHASE 1  — Khối mềm offline
PHASE 2  — Âm thanh và rung
PHASE 3  — Phòng multiplayer
PHASE 4  — Đồng bộ chạm
PHASE 5  — Làm mượt mạng
PHASE 6  — Mobile polish
PHASE 7  — Bảo mật và observability
PHASE 8  — Deployment
PHASE 9  — Analytics thử nghiệm
PHASE 10 — Đấu vật 1v1
PHASE 11 — AI sau MVP
```

---

# 29. Nguyên tắc quan trọng nhất

```text
Đầu tiên phải chứng minh rằng:
Một người chạm và một người khác cảm nhận được điều đó là đủ thú vị.

Nếu điều này chưa hấp dẫn:
Không thêm AI.
Không thêm đấu vật.
Không thêm vật phẩm.
Không thêm mạng xã hội.
```
