using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

/// <summary>
/// Охотник: ходит в 8 направлениях (WASD / стрелки) и стреляет в сторону курсора (ЛКМ / пробел).
/// Работает и со старым Input Manager, и с новым Input System.
/// </summary>
[RequireComponent(typeof(Rigidbody2D))]
public class PlayerController : MonoBehaviour
{
    [SerializeField] private float speed = 5f;
    [SerializeField] private Bullet bulletPrefab;
    [SerializeField] private float fireCooldown = 0.2f;
    [SerializeField] private float muzzleOffset = 0.5f;

    private Rigidbody2D body;
    private Camera cam;
    private Vector2 moveInput;
    private float cooldown;

    private void Awake()
    {
        body = GetComponent<Rigidbody2D>();
        body.gravityScale = 0f;
        body.freezeRotation = true;
        cam = Camera.main;
    }

    private void Update()
    {
        moveInput = ReadMove();

        cooldown -= Time.deltaTime;
        if (ReadFire() && cooldown <= 0f)
        {
            Shoot();
            cooldown = fireCooldown;
        }
    }

    private void FixedUpdate()
    {
#if UNITY_6000_0_OR_NEWER
        body.linearVelocity = moveInput * speed;
#else
        body.velocity = moveInput * speed;
#endif
    }

    private void Shoot()
    {
        if (bulletPrefab == null)
        {
            Debug.LogWarning("PlayerController: не задан Bullet Prefab", this);
            return;
        }
        if (cam == null) return;

        Vector3 screen = ReadPointer();
        screen.z = -cam.transform.position.z;
        Vector2 mouse = cam.ScreenToWorldPoint(screen);

        Vector2 aim = (mouse - (Vector2)transform.position).normalized;
        if (aim == Vector2.zero) aim = Vector2.right;

        Vector2 spawn = (Vector2)transform.position + aim * muzzleOffset;
        float angle = Mathf.Atan2(aim.y, aim.x) * Mathf.Rad2Deg;
        Bullet bullet = Instantiate(bulletPrefab, spawn, Quaternion.Euler(0f, 0f, angle));
        bullet.Launch(aim);
    }

    private static Vector2 ReadMove()
    {
#if ENABLE_INPUT_SYSTEM
        Keyboard k = Keyboard.current;
        if (k == null) return Vector2.zero;
        float x = (k.dKey.isPressed || k.rightArrowKey.isPressed ? 1f : 0f)
                - (k.aKey.isPressed || k.leftArrowKey.isPressed ? 1f : 0f);
        float y = (k.wKey.isPressed || k.upArrowKey.isPressed ? 1f : 0f)
                - (k.sKey.isPressed || k.downArrowKey.isPressed ? 1f : 0f);
        return Vector2.ClampMagnitude(new Vector2(x, y), 1f);
#else
        return Vector2.ClampMagnitude(new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical")), 1f);
#endif
    }

    private static bool ReadFire()
    {
#if ENABLE_INPUT_SYSTEM
        bool mouse = Mouse.current != null && Mouse.current.leftButton.isPressed;
        bool space = Keyboard.current != null && Keyboard.current.spaceKey.isPressed;
        return mouse || space;
#else
        return Input.GetMouseButton(0) || Input.GetKey(KeyCode.Space);
#endif
    }

    private static Vector3 ReadPointer()
    {
#if ENABLE_INPUT_SYSTEM
        return Mouse.current != null ? (Vector3)Mouse.current.position.ReadValue() : Vector3.zero;
#else
        return Input.mousePosition;
#endif
    }
}
