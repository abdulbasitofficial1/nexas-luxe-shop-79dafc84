
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <Label>Button style</Label>
                <Select
                  value={draft.theme.buttonStyle}
                  onValueChange={(v) =>
                    patch({
                      theme: { ...draft.theme, buttonStyle: v as (typeof EVENT_BUTTON_STYLES)[number] },
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EVENT_BUTTON_STYLES.map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Background style</Label>
                <Select
                  value={draft.theme.backgroundStyle}
                  onValueChange={(v) =>
                    patch({
                      theme: {
                        ...draft.theme,
                        backgroundStyle: v as (typeof EVENT_BACKGROUND_STYLES)[number],
                      },
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EVENT_BACKGROUND_STYLES.map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Celebration animation</Label>
                <Select
                  value={draft.theme.animation}
                  onValueChange={(v) =>
                    patch({
                      theme: { ...draft.theme, animation: v as (typeof EVENT_ANIMATIONS)[number] },
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EVENT_ANIMATIONS.map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border/60 p-4">
            <div>
              <p className="text-sm font-semibold">Activate this event</p>
              <p className="text-xs text-muted-foreground">
                When on, the storefront follows the schedule automatically.
              </p>
            </div>
            <Switch
              checked={draft.enabled}
              onCheckedChange={(v) =>
                patch({ enabled: v, status: v ? "scheduled" : "draft" })
              }
            />
          </div>

          <div className="flex justify-end gap-2 pb-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button variant="gold" onClick={onSave}>
              {editing ? "Save changes" : "Create event"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
