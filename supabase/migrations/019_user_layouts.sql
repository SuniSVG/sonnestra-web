-- Bố cục canvas theo từng tài khoản (thay cho localStorage dùng chung trên trình duyệt)
CREATE TABLE IF NOT EXISTS public.user_layouts (
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    layout_key TEXT NOT NULL,
    layout JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, layout_key)
);

ALTER TABLE public.user_layouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_layouts_select_own" ON public.user_layouts
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "user_layouts_write_own" ON public.user_layouts
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
