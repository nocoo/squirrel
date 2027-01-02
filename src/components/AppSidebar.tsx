import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Sidebar as BasaltSidebar,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPalette,
  SidebarBrand,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarNav,
  SidebarSearch,
  SidebarToggle,
  SidebarUser,
} from "@nocoo/basalt";
import { TooltipProvider } from "@nocoo/basalt/components/tooltip";
import { Bot, KeyRound, LayoutDashboard, type LucideIcon, ScrollText } from "@nocoo/basalt/icons";
import { useCallback, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { getUserDisplay } from "@/lib/user-display";
import { APP_VERSION } from "@/lib/version";
import { useMe } from "@/viewmodels/useMe";

const ACCESS_LOGOUT_URL = "/cdn-cgi/access/logout";

interface NavItem {
  title: string;
  icon: LucideIcon;
  path: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "控制台",
    items: [
      { title: "概览", icon: LayoutDashboard, path: "/admin" },
      { title: "密钥库", icon: KeyRound, path: "/admin/secrets" },
      { title: "客户端与凭证", icon: Bot, path: "/admin/clients" },
    ],
  },
  {
    label: "安全",
    items: [{ title: "审计日志", icon: ScrollText, path: "/admin/logs" }],
  },
];

function isActive(pathname: string, path: string): boolean {
  if (path === "/admin") {
    return pathname === "/admin" || pathname === "/admin/";
  }
  return pathname === path || pathname.startsWith(`${path}/`);
}

interface SidebarProps {
  ariaLabel: string;
  variant?: "desktop" | "mobile";
  className?: string;
  onNavigate?: () => void;
  onDismiss?: () => void;
}

function SquirrelSidebarBody({
  variant,
  onNavigate,
  onDismiss,
}: {
  variant?: SidebarProps["variant"];
  onNavigate?: () => void;
  onDismiss?: () => void;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { data: meUser } = useMe();
  const [searchOpen, setSearchOpen] = useState(false);
  const {
    name: userName,
    initial,
    email: userEmail,
    avatar: userAvatarUrl,
  } = getUserDisplay(meUser);

  const handleSelect = useCallback(
    (path: string) => {
      setSearchOpen(false);
      navigate(path);
      onNavigate?.();
    },
    [navigate, onNavigate],
  );

  const avatar = (
    <Avatar>
      {userAvatarUrl ? <AvatarImage src={userAvatarUrl} alt={userName} /> : null}
      <AvatarFallback className="text-basalt-sm">{initial}</AvatarFallback>
    </Avatar>
  );

  return (
    <>
      <SidebarHeader>
        <SidebarBrand
          logo={<img src="/logo-48.png" alt="" width={24} height={24} />}
          name="Squirrel"
          version={`v${APP_VERSION}`}
          action={
            variant === "mobile" ? (
              <SidebarToggle
                mode="dismiss"
                dismissLabel="关闭导航菜单"
                {...(onDismiss ? { onDismiss } : {})}
              />
            ) : (
              <SidebarToggle expandLabel="展开侧边栏" collapseLabel="收起侧边栏" />
            )
          }
        />
      </SidebarHeader>
      <SidebarNav>
        <SidebarSearch
          registerShortcut={variant !== "mobile"}
          shortcut="⌘K"
          onClick={(event) => {
            event.preventDefault();
            setSearchOpen(true);
          }}
        >
          搜索
        </SidebarSearch>
        {NAV_GROUPS.map((group) => (
          <SidebarGroup key={group.label} label={group.label}>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <SidebarItem
                  key={item.path}
                  href={item.path}
                  active={isActive(pathname, item.path)}
                  icon={
                    <Icon className="size-basalt-icon-lg" strokeWidth={1.5} aria-hidden="true" />
                  }
                  label={item.title}
                  onClick={onNavigate}
                />
              );
            })}
          </SidebarGroup>
        ))}
      </SidebarNav>
      <SidebarFooter>
        <SidebarUser
          name={userName}
          email={userEmail || undefined}
          avatar={avatar}
          tooltip={userEmail ? `${userName} (${userEmail})` : userName}
          signOutHref={ACCESS_LOGOUT_URL}
          signOutLabel="退出登录"
        />
      </SidebarFooter>

      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder="搜索页面..." />
        <CommandList>
          <CommandEmpty>未找到结果</CommandEmpty>
          {NAV_GROUPS.map((group) => (
            <CommandGroup key={group.label} heading={group.label}>
              {group.items.map((item) => (
                <CommandItem
                  key={item.path}
                  value={item.title}
                  onSelect={() => handleSelect(item.path)}
                >
                  <item.icon
                    className="size-basalt-icon-lg text-basalt-muted-foreground"
                    strokeWidth={1.5}
                  />
                  <span>{item.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandPalette>
    </>
  );
}

export function AppSidebar({
  ariaLabel,
  variant = "desktop",
  className,
  onNavigate,
  onDismiss,
}: SidebarProps) {
  return (
    <TooltipProvider delayDuration={0}>
      <BasaltSidebar aria-label={ariaLabel} resizable={false} className={className}>
        <SquirrelSidebarBody
          variant={variant}
          {...(onNavigate ? { onNavigate } : {})}
          {...(onDismiss ? { onDismiss } : {})}
        />
      </BasaltSidebar>
    </TooltipProvider>
  );
}
