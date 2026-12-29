import { NextRequest, NextResponse } from "next/server";

const backend = (process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.tranphanminhtien.id.vn").replace(/\/$/, "");
const refreshName = process.env.AUTH_REFRESH_COOKIE_NAME || "nm_refresh_token";
const access = "miraigo_admin_access";
const refresh = "miraigo_admin_refresh";
const cookie = { httpOnly: true, sameSite: "strict", path: "/api/v1", secure: process.env.NODE_ENV === "production" } as const;
const noStore = { "Cache-Control": "private, no-store" };

// Keep this gateway limited to operations provided by the console.
const routes: Record<string, RegExp> = {
  GET: /^(admin\/learning\/(summary|resources|exams)|users\/me|admin\/users|courses|grammar-books|vocab\/(courses(\/\d+)?|sets(\/[\w-]+\/words)?)|jlpt\/exams(\/\d+)?|xp\/(leaderboard|summary))$/u,
  POST: /^(admin\/learning\/resources|vocab\/sets(\/[\w-]+\/words)?|auth\/(authenticate|logout)|admin\/(users|vocab\/import)|courses|courses\/\d+\/chapters|chapters\/\d+\/sections|sections\/\d+\/lessons|jlpt\/community-exams\/import)$/,
  PUT: /^((admin\/users|courses|chapters|sections|lessons)\/\d+|vocab\/sets\/[\w-]+(\/words\/[\w-]+)?)$/,
  DELETE: /^((admin\/users|courses|chapters|sections|lessons)\/\d+|vocab\/sets\/[\w-]+(\/words\/[\w-]+)?)$/,
};

function error(status: number, message: string) {
  return NextResponse.json({ status, message }, { status, headers: noStore });
}

function clear(response: NextResponse) {
  response.cookies.set(access, "", { ...cookie, maxAge: 0 });
  response.cookies.set(refresh, "", { ...cookie, maxAge: 0 });
  return response;
}

function request(path: string, token?: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  if (token) headers.set("Authorization", "Bearer " + token);
  return fetch(backend + "/api/v1/" + path, {
    ...init, headers, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(30000)
  });
}

function revoke(token?: string, refreshToken?: string) {
  return request("auth/logout", token, {
    method: "POST", headers: refreshToken ? { Cookie: refreshName + "=" + refreshToken } : {}
  });
}

async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const path = (await ctx.params).path.join("/");
  const method = req.method;
  if (!routes[method]?.test(path)) return error(404, "Đường dẫn không hợp lệ.");
  if (req.headers.get("X-MiraiGo-Admin") !== "1" ||
      (req.headers.has("origin") && req.headers.get("origin") !== req.nextUrl.origin)) {
    return error(403, "Yêu cầu không hợp lệ.");
  }
  let token = req.cookies.get(access)?.value;
  let refreshToken = req.cookies.get(refresh)?.value;
  const login = path === "auth/authenticate";
  const logout = path === "auth/logout";
  try {
    if (logout) {
      const result = await revoke(token, refreshToken);
      return clear(result.ok ? new NextResponse(null, { status: 204, headers: noStore }) :
        error(502, "Không thể thu hồi phiên trên máy chủ."));
    }
    if (login) {
      const result = await request(path, undefined, {
        method, headers: { "Content-Type": "application/json" }, body: await req.text()
      });
      if (!result.ok) return error(result.status, result.status >= 500 ?
        "Máy chủ đăng nhập đang gặp sự cố." : "Không thể đăng nhập. Hãy kiểm tra tài khoản và mật khẩu.");
      token = (await result.json()).data?.token;
      refreshToken = result.headers.getSetCookie()
        .find(value => value.startsWith(refreshName + "="))?.split(";")[0].slice(refreshName.length + 1);
    }
    if (!token) return error(401, "Vui lòng đăng nhập.");
    const profile = await request("users/me", token);
    if (profile.status === 401 || profile.status === 403) {
      return clear(error(401, "Phiên đăng nhập đã hết hạn."));
    }
    if (!profile.ok) return error(502, "Không kiểm tra được quyền truy cập.");
    const envelope = await profile.json();
    if (envelope.data?.role !== "ADMIN") {
      await revoke(token, refreshToken).catch(() => undefined);
      return clear(error(login ? 403 : 401, "Chỉ tài khoản quản trị viên được truy cập trang này."));
    }
    if (login || path === "users/me") {
      const response = NextResponse.json(envelope, { headers: noStore });
      if (login) {
        response.cookies.set(access, token, cookie);
        response.cookies.set(refresh, refreshToken || "", cookie);
      }
      return response;
    }

    const type = req.headers.get("content-type");
    const result = await request(path + req.nextUrl.search, token, {
      method, headers: type ? { "Content-Type": type } : {},
      body: req.body ? await req.arrayBuffer() : undefined
    });
    if (result.status === 401) return clear(error(401, "Phiên đăng nhập đã hết hạn."));
    if (result.status === 204) return new NextResponse(null, { status: 204 });
    if (!result.headers.get("content-type")?.includes("application/json")) {
      return error(result.ok ? 502 : result.status, "Máy chủ không trả về dữ liệu hợp lệ.");
    }
    return new NextResponse(result.body, {
      status: result.status, headers: { ...noStore, "Content-Type": "application/json" }
    });
  } catch {
    const response = error(502, "Không kết nối được với máy chủ MiraiGo. Vui lòng thử lại.");
    return logout ? clear(response) : response;
  }
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
