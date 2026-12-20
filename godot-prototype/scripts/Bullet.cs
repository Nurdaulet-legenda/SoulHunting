using Godot;

/// <summary>
/// Пуля: летит по прямой, исчезает при попадании в стену или по истечении времени жизни.
/// </summary>
public partial class Bullet : Area2D
{
    [Export] public float Speed { get; set; } = 400f;
    [Export] public float Lifetime { get; set; } = 1.5f;

    public Vector2 Direction { get; set; } = Vector2.Right;

    public override void _Ready()
    {
        BodyEntered += OnBodyEntered;
    }

    public override void _PhysicsProcess(double delta)
    {
        Position += Direction * Speed * (float)delta;

        Lifetime -= (float)delta;
        if (Lifetime <= 0f) QueueFree();
    }

    private void OnBodyEntered(Node2D body)
    {
        // Маска столкновений пули включает только стены (слой 1), поэтому игрока она не задевает.
        QueueFree();
    }
}
