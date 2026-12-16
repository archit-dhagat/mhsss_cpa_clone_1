"use client";

import * as React from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export const DropdownMenu = Menu.Root;
export const DropdownMenuTrigger = Menu.Trigger;
export const DropdownMenuGroup = Menu.Group;
export const DropdownMenuRadioGroup = Menu.RadioGroup;

export const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof Menu.Content>,
  React.ComponentPropsWithoutRef<typeof Menu.Content>
>(({ className, sideOffset = 8, align = "end", collisionPadding = 8, ...props }, ref) => (
  <Menu.Portal>
    <Menu.Content
      ref={ref}
      sideOffset={sideOffset}
      align={align}
      collisionPadding={collisionPadding}
      className={cn(
        "z-50 min-w-[12rem] max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border border-line bg-raised p-1 text-foreground shadow-overlay outline-none",
        "origin-[var(--radix-dropdown-menu-content-transform-origin)] data-[state=open]:animate-pop-in data-[state=closed]:animate-pop-out",
        className
      )}
      {...props}
    />
  </Menu.Portal>
));
DropdownMenuContent.displayName = "DropdownMenuContent";

const itemClass =
  "relative flex min-h-[3rem] cursor-default select-none items-center gap-3 rounded-md px-3 py-2 text-base outline-none transition-colors data-[disabled]:pointer-events-none data-[highlighted]:bg-ink-100 data-[disabled]:opacity-50 [&>svg]:h-[1.125rem] [&>svg]:w-[1.125rem] [&>svg]:shrink-0 [&>svg]:text-muted";

export const DropdownMenuItem = React.forwardRef<
  React.ElementRef<typeof Menu.Item>,
  React.ComponentPropsWithoutRef<typeof Menu.Item> & { tone?: "default" | "danger" }
>(({ className, tone = "default", ...props }, ref) => (
  <Menu.Item
    ref={ref}
    data-own-focus=""
    className={cn(itemClass, tone === "danger" && "text-danger-700 [&>svg]:text-danger-600", className)}
    {...props}
  />
));
DropdownMenuItem.displayName = "DropdownMenuItem";

export const DropdownMenuRadioItem = React.forwardRef<
  React.ElementRef<typeof Menu.RadioItem>,
  React.ComponentPropsWithoutRef<typeof Menu.RadioItem>
>(({ className, children, ...props }, ref) => (
  <Menu.RadioItem ref={ref} data-own-focus="" className={cn(itemClass, "pr-8", className)} {...props}>
    {children}
    <span className="absolute right-3 flex h-4 w-4 items-center justify-center">
      <Menu.ItemIndicator>
        <Check className="h-4 w-4 text-brand-700" aria-hidden="true" />
      </Menu.ItemIndicator>
    </span>
  </Menu.RadioItem>
));
DropdownMenuRadioItem.displayName = "DropdownMenuRadioItem";

export const DropdownMenuLabel = React.forwardRef<
  React.ElementRef<typeof Menu.Label>,
  React.ComponentPropsWithoutRef<typeof Menu.Label>
>(({ className, ...props }, ref) => (
  <Menu.Label
    ref={ref}
    className={cn("px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted", className)}
    {...props}
  />
));
DropdownMenuLabel.displayName = "DropdownMenuLabel";

export const DropdownMenuSeparator = React.forwardRef<
  React.ElementRef<typeof Menu.Separator>,
  React.ComponentPropsWithoutRef<typeof Menu.Separator>
>(({ className, ...props }, ref) => (
  <Menu.Separator ref={ref} className={cn("-mx-1 my-1 h-px bg-line", className)} {...props} />
));
DropdownMenuSeparator.displayName = "DropdownMenuSeparator";
