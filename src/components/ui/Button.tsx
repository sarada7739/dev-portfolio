"use client";

import { Button as AstryxButton } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";

type ButtonProps = {
  href: string;
  children: string;
  arrow: "down" | "up-right";
  tone?: "primary" | "secondary";
  external?: boolean;
};

export default function Button({
  href,
  children,
  arrow,
  tone = "primary",
  external,
}: ButtonProps) {
  return (
    <AstryxButton
      href={href}
      label={children}
      size="lg"
      variant={tone}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={`action-button action-${tone}`}
      endContent={
        <Icon
          icon={arrow === "down" ? "arrowDown" : "arrowUp"}
          color="inherit"
          className={arrow === "up-right" ? "arrow-diagonal" : undefined}
        />
      }
    />
  );
}
