using UnityEngine;

/// <summary>
/// Пуля: летит по прямой, исчезает при попадании в стену или по истечении времени жизни.
/// Коллайдер автоматически становится триггером.
/// </summary>
[RequireComponent(typeof(Rigidbody2D), typeof(Collider2D))]
public class Bullet : MonoBehaviour
{
    [SerializeField] private float speed = 12f;
    [SerializeField] private float lifetime = 1.5f;

    private Rigidbody2D body;

    private void Awake()
    {
        body = GetComponent<Rigidbody2D>();
        body.gravityScale = 0f;
        body.collisionDetectionMode = CollisionDetectionMode2D.Continuous;
        GetComponent<Collider2D>().isTrigger = true;
    }

    public void Launch(Vector2 direction)
    {
#if UNITY_6000_0_OR_NEWER
        body.linearVelocity = direction.normalized * speed;
#else
        body.velocity = direction.normalized * speed;
#endif
        Destroy(gameObject, lifetime);
    }

    private void OnTriggerEnter2D(Collider2D other)
    {
        // Не задеваем игрока и другие триггеры (например, другие пули).
        if (other.isTrigger || other.GetComponent<PlayerController>() != null) return;
        Destroy(gameObject);
    }
}
