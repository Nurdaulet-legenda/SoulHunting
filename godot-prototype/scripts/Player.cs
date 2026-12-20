using Godot;

/// <summary>
/// Охотник: ходит в 8 направлениях и стреляет в сторону курсора.
/// </summary>
public partial class Player : CharacterBody2D
{
    [Export] public float Speed { get; set; } = 160f;
    [Export] public float FireCooldown { get; set; } = 0.2f;
    [Export] public float MuzzleOffset { get; set; } = 16f;
    [Export] public PackedScene BulletScene { get; set; }

    private float _cooldown;

    public override void _Ready()
    {
        EnsureInputActions();
    }

    public override void _PhysicsProcess(double delta)
    {
        Vector2 direction = Input.GetVector("move_left", "move_right", "move_up", "move_down");
        Velocity = direction * Speed;
        MoveAndSlide();

        _cooldown -= (float)delta;
        if (Input.IsActionPressed("shoot") && _cooldown <= 0f)
        {
            Shoot();
            _cooldown = FireCooldown;
        }
    }

    private void Shoot()
    {
        if (BulletScene == null)
        {
            GD.PushWarning("Player: не задан BulletScene");
            return;
        }

        Vector2 aim = GlobalPosition.DirectionTo(GetGlobalMousePosition());
        if (aim == Vector2.Zero) aim = Vector2.Right;

        var bullet = BulletScene.Instantiate<Bullet>();
        bullet.Direction = aim;
        // Пуля живёт в комнате, а не внутри игрока, чтобы не двигаться вместе с ним.
        GetTree().CurrentScene.AddChild(bullet);
        bullet.GlobalPosition = GlobalPosition + aim * MuzzleOffset;
        bullet.Rotation = aim.Angle();
    }

    /// <summary>
    /// Регистрирует управление в коде, чтобы прототип запускался без настройки Input Map.
    /// Если действие уже задано в Project Settings, оно не перезаписывается.
    /// </summary>
    private static void EnsureInputActions()
    {
        AddKeyAction("move_left", Key.A, Key.Left);
        AddKeyAction("move_right", Key.D, Key.Right);
        AddKeyAction("move_up", Key.W, Key.Up);
        AddKeyAction("move_down", Key.S, Key.Down);

        if (!InputMap.HasAction("shoot"))
        {
            InputMap.AddAction("shoot");
            InputMap.ActionAddEvent("shoot", new InputEventMouseButton { ButtonIndex = MouseButton.Left });
            InputMap.ActionAddEvent("shoot", new InputEventKey { PhysicalKeycode = Key.Space });
        }
    }

    private static void AddKeyAction(string action, params Key[] keys)
    {
        if (InputMap.HasAction(action)) return;
        InputMap.AddAction(action);
        foreach (Key key in keys)
            InputMap.ActionAddEvent(action, new InputEventKey { PhysicalKeycode = key });
    }
}
