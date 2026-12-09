-- ============================================================================
-- Migration 0012: Chat Message Editing (10-minute edit window)
-- ============================================================================
-- Adds `edited_at` to `public.messages` and a secure RPC `public.edit_message`
-- allowing a message sender to edit their own message body within 10 minutes
-- of creation.
-- ============================================================================

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS edited_at timestamptz NULL;

CREATE OR REPLACE FUNCTION public.edit_message(
  p_message_id uuid,
  p_body text
)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_msg public.messages%ROWTYPE;
  v_trimmed text;
  v_edited_at timestamptz;
BEGIN
  v_trimmed := trim(coalesce(p_body, ''));
  IF length(v_trimmed) = 0 THEN
    RAISE EXCEPTION 'Message body cannot be empty';
  END IF;

  SELECT *
  INTO v_msg
  FROM public.messages
  WHERE id = p_message_id
    AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Message not found';
  END IF;

  IF v_msg.sender_id <> auth.uid() THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  IF NOT (
    public.is_workspace_lawyer(v_msg.workspace_id)
    OR (public.is_workspace_client(v_msg.workspace_id) AND v_msg.client_id = auth.uid())
  ) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  IF now() - v_msg.created_at > interval '10 minutes' THEN
    RAISE EXCEPTION 'Edit window expired';
  END IF;

  v_edited_at := now();

  UPDATE public.messages
  SET body = v_trimmed,
      edited_at = v_edited_at
  WHERE id = p_message_id;

  RETURN v_edited_at;
END;
$$;

REVOKE ALL ON FUNCTION public.edit_message(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.edit_message(uuid, text) TO authenticated;
